"""OkVevo portal gateway helpers — token lifecycle, media quote/spend gate, availability.

The desktop app writes the Firebase ID token (rotates ~hourly) and refresh
token to files and exports ``OKVEVO_FIREBASE_ID_TOKEN_FILE`` /
``OKVEVO_WEB_ORIGIN`` into the agent environment. Everything here re-reads
those files per call — nothing caches a token.

Owned by OkVevo (not upstream Hermes). Imported by ``plugins/okvevo`` and
``plugins/model-providers/okvevo``.
"""

from __future__ import annotations

import logging
import os
import re
import uuid
from typing import Optional

logger = logging.getLogger(__name__)

OKVEVO_ORIGIN_MISSING = (
    "You're signed in but the OkVevo portal URL is not configured. "
    "This build's pack-env is empty or unreadable. Reinstall the official OkVevo app."
)


class OkvevoGatewayConfigError(Exception):
    """User-visible config error; str() is the chat bubble."""


def read_okvevo_id_token() -> Optional[str]:
    path = (os.environ.get("OKVEVO_FIREBASE_ID_TOKEN_FILE") or "").strip()
    if not path:
        return None
    try:
        with open(path, encoding="utf-8") as fh:
            token = fh.read().strip()
    except OSError:
        return None
    return token or None


def _okvevo_id_token_path() -> Optional[str]:
    path = (os.environ.get("OKVEVO_FIREBASE_ID_TOKEN_FILE") or "").strip()
    return path or None


def read_okvevo_org_public_id() -> Optional[str]:
    """Active org public_id for X-OkVevo-Org. Re-read per request like the token file."""
    path = (os.environ.get("OKVEVO_ORG_FILE") or "").strip()
    if not path:
        # Sibling of the ID token file when Electron wrote okvevo-org under HERMES_HOME.
        id_path = _okvevo_id_token_path()
        if not id_path:
            return None
        from pathlib import Path

        path = str(Path(id_path).with_name("okvevo-org"))
    try:
        with open(path, encoding="utf-8") as fh:
            org = fh.read().strip()
    except OSError:
        return None
    return org or None


def okvevo_org_headers() -> dict[str, str]:
    """``X-OkVevo-Org`` for the selected account, or ``{}`` when Personal."""
    org = read_okvevo_org_public_id()
    if not org:
        return {}
    return {"X-OkVevo-Org": org}


def _targets_okvevo_portal(url: str) -> bool:
    origin = okvevo_web_origin()
    text = (url or "").strip()
    return bool(origin) and (text == origin or text.startswith(origin + "/"))


def apply_okvevo_org_header(request) -> None:
    """httpx hook: set the org header on portal-origin requests only."""
    if not _targets_okvevo_portal(str(getattr(request, "url", "") or "")):
        return
    for key, value in okvevo_org_headers().items():
        request.headers[key] = value


async def apply_okvevo_org_header_async(request) -> None:
    """Async twin of :func:`apply_okvevo_org_header` for ``DefaultAsyncHttpxClient``."""
    apply_okvevo_org_header(request)


def async_portal_http_client(base_url: str):
    """Portal-origin async client that stamps ``X-OkVevo-Org``, else ``None``."""
    if not _targets_okvevo_portal(str(base_url or "").rstrip("/")):
        return None
    import openai

    return openai.DefaultAsyncHttpxClient(
        event_hooks={"request": [apply_okvevo_org_header_async]},
    )


def okvevo_portal_headers(bearer: str, *, key_scheme: bool = False) -> dict[str, str]:
    """Authorization (+ optional X-OkVevo-Org) for portal HTTP calls."""
    headers = {
        "Authorization": f"{'Key' if key_scheme else 'Bearer'} {bearer}",
    }
    headers.update(okvevo_org_headers())
    return headers


def read_okvevo_refresh_token() -> Optional[str]:
    """Refresh token next to the ID token file (Electron writes both).

    Re-reading the ID token file alone cannot survive a 1h expiry — the JWT
    itself is stale. The refresh token is the durable half.
    """
    explicit = (os.environ.get("OKVEVO_FIREBASE_REFRESH_TOKEN_FILE") or "").strip()
    if explicit:
        path = explicit
    else:
        id_path = _okvevo_id_token_path()
        if not id_path:
            return None
        # Sibling of okvevo-firebase-id-token → okvevo-firebase-refresh-token
        from pathlib import Path

        path = str(Path(id_path).with_name("okvevo-firebase-refresh-token"))
    try:
        with open(path, encoding="utf-8") as fh:
            token = fh.read().strip()
    except OSError:
        return None
    return token or None


def id_token_claims(id_token: str) -> dict:
    """Best-effort claims of a Firebase ID JWT (unverified; the portal verifies). {} if unreadable."""
    try:
        import base64
        import json as _json

        part = id_token.split(".")[1]
        pad = "=" * (-len(part) % 4)
        claims = _json.loads(base64.urlsafe_b64decode(part + pad))
        return claims if isinstance(claims, dict) else {}
    except (IndexError, ValueError, TypeError, OSError):
        return {}


def id_token_exp_unix(id_token: str) -> Optional[int]:
    """Best-effort `exp` claim from a Firebase ID JWT. None if unreadable."""
    exp = id_token_claims(id_token).get("exp")
    return int(exp) if isinstance(exp, (int, float)) and not isinstance(exp, bool) else None


# Refresh when fewer than 5 minutes remain (matches Electron refreshDelayMs skew).
_ID_TOKEN_REFRESH_SKEW_S = 5 * 60


def id_token_needs_refresh(id_token: str, *, now: Optional[float] = None) -> bool:
    exp = id_token_exp_unix(id_token)
    if exp is None:
        return False
    import time as _time

    return float(exp) - (now if now is not None else _time.time()) <= _ID_TOKEN_REFRESH_SKEW_S


def _write_secret_file(path: str, value: str) -> None:
    import os as _os
    import tempfile
    from pathlib import Path

    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=str(target.parent), prefix=".okvevo-tok-")
    try:
        with _os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(value)
        _os.chmod(tmp, 0o600)
        _os.replace(tmp, path)
    except Exception:
        try:
            _os.unlink(tmp)
        except OSError:
            pass
        raise


def refresh_okvevo_id_token(*, force: bool = False, now: Optional[float] = None) -> Optional[str]:
    """Exchange the refresh token for a fresh ID token; rewrite the ID file.

    Returns the new ID token, or the current one if refresh was not needed /
    not possible. Never raises — a failed refresh leaves the old token in place.
    """
    current = read_okvevo_id_token()
    if not current:
        return None
    if not force and not id_token_needs_refresh(current, now=now):
        return current
    refresh = read_okvevo_refresh_token()
    origin = (os.environ.get("OKVEVO_WEB_ORIGIN") or "").strip().rstrip("/")
    id_path = _okvevo_id_token_path()
    if not refresh or not origin or not id_path:
        return current
    import json as _json
    import urllib.error
    import urllib.request
    from pathlib import Path

    try:
        req = urllib.request.Request(
            f"{origin}/api/auth/desktop/refresh",
            data=_json.dumps({"refreshToken": refresh}).encode("utf-8"),
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = _json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, ValueError, OSError) as exc:
        logger.warning("okvevo id token refresh failed: %s", exc)
        return current
    new_id = body.get("idToken") if isinstance(body, dict) else None
    if not isinstance(new_id, str) or not new_id.strip():
        return current
    new_id = new_id.strip()
    try:
        _write_secret_file(id_path, new_id)
        new_refresh = body.get("refreshToken") if isinstance(body, dict) else None
        if isinstance(new_refresh, str) and new_refresh.strip():
            refresh_path = (os.environ.get("OKVEVO_FIREBASE_REFRESH_TOKEN_FILE") or "").strip() or str(
                Path(id_path).with_name("okvevo-firebase-refresh-token")
            )
            _write_secret_file(refresh_path, new_refresh.strip())
    except OSError as exc:
        logger.warning("okvevo id token write failed: %s", exc)
        return current
    return new_id


def ensure_okvevo_id_token(*, force: bool = False, now: Optional[float] = None) -> Optional[str]:
    """ID token for a portal call: refresh proactively when near expiry, else re-read."""
    refreshed = refresh_okvevo_id_token(force=force, now=now)
    return refreshed or read_okvevo_id_token()


def okvevo_signed_in() -> bool:
    """True when a non-empty OkVevo Firebase ID token file is present."""
    return bool(read_okvevo_id_token())


def okvevo_web_origin() -> str:
    """Portal origin from the pack-env, or '' when unset (CLI/dev runs)."""
    return (os.environ.get("OKVEVO_WEB_ORIGIN") or "").strip().rstrip("/")


def okvevo_gateway_base_url() -> str:
    origin = okvevo_web_origin()
    if not origin:
        raise OkvevoGatewayConfigError(OKVEVO_ORIGIN_MISSING)
    return f"{origin}/api/gateway"


def okvevo_is_internal_channel() -> bool:
    """Internal team builds keep raw vendor errors; public builds get the copy deck."""
    return (os.environ.get("OKVEVO_BUILD_CHANNEL") or "").strip().lower() == "internal"


MEDIA_QUOTE_FAILED = "Couldn't price this model right now — try again or pick another model"


def okvevo_media_quote(model: str, args: dict, run_id: str) -> dict:
    """POST /api/gateway/media/quote. Read-only (no reserve, no debit).

    ``{"credits": int, "affordable": bool}`` when priced, else ``{"error": msg}``.
    A 400 keeps the portal's reason (the agent can fix its args); anything
    else is the fail-closed copy — the gate never prompts without a number.
    """
    token = ensure_okvevo_id_token()
    if not token:
        return {"error": "Sign in to OkVevo to generate images and videos."}
    try:
        import httpx

        url = f"{okvevo_gateway_base_url()}/media/quote"

        def _post(bearer: str):
            return httpx.post(url, headers=okvevo_portal_headers(bearer),
                              json={"model": model, "args": args, "run_id": run_id}, timeout=20.0)

        res = _post(token)
        if res.status_code in (401, 403):
            refreshed = ensure_okvevo_id_token(force=True)
            if refreshed and refreshed != token:
                res = _post(refreshed)
        if res.status_code == 400:
            error = (res.json() or {}).get("error")
            if isinstance(error, dict) and isinstance(error.get("message"), str):
                if error.get("code") == "invalid_setting" and isinstance(error.get("fields"), list):
                    return {"error": error["message"], "code": "invalid_setting", "fields": error["fields"]}
                return {"error": error["message"]}
        if res.status_code != 200:
            logger.warning("okvevo media quote %s: HTTP %s", model, res.status_code)
            return {"error": MEDIA_QUOTE_FAILED}
        body = res.json()
        credits = body.get("credits")
        if not isinstance(credits, (int, float)) or isinstance(credits, bool) or credits <= 0:
            return {"error": MEDIA_QUOTE_FAILED}
        short = body.get("credits_short") if isinstance(body.get("credits_short"), dict) else {}
        return {"credits": int(credits), "affordable": body.get("affordable") is True,
                "up_to": body.get("upTo") is True, "short": short.get("message")}
    except Exception as exc:
        logger.warning("okvevo media quote failed (%s): %s", model, exc)
        return {"error": MEDIA_QUOTE_FAILED}


_SAME_PRICE_SETTINGS = ("aspect_ratio", "output_format")
_PRICED_SETTINGS = ("duration", "resolution", "num_outputs")


def _size(value) -> tuple[float, str] | None:
    m = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*([a-zA-Z]*)\s*", str(value))
    return (float(m[1]), m[2].lower()) if m else None


def _same_or_cheaper_fixes(fields: list) -> dict:
    """The portal's suggestions, only when every one keeps the price the same or lower
    (a shorter clip, a lower resolution, fewer outputs, another shape). Else {} → ask."""
    fixes = {}
    for f in fields:
        if not isinstance(f, dict) or "suggested" not in f:
            return {}
        field, got, suggested = f.get("field"), f.get("got"), f["suggested"]
        if field in _PRICED_SETTINGS:
            g, s = _size(got), _size(suggested)
            if not (g and s and g[1] == s[1] and s[0] <= g[0]):
                return {}
        elif field not in _SAME_PRICE_SETTINGS:
            return {}
        fixes[field] = suggested
    return fixes


def okvevo_media_spend_gate(tool_name: str, model: str, display_name: str, args: dict, run_id: str):
    """Quote → balance check → human approval. ``(credits, None, None, said)`` to
    proceed (credits is what the submit sends as ``approved_credits``), else
    ``(None, message, error_type, said)``. Denial returns before any hold exists.

    With approvals off, an ``invalid_setting`` answer takes the portal's suggestions
    only when they cost the same or less; ``args`` is updated in place and ``said``
    carries ``adjusted``. Otherwise ``said`` carries the ``fields`` to ask about."""
    from plugins.okvevo.errors import CREDITS_COPY
    from tools.approval import is_approval_bypass_active, request_tool_approval

    quote = okvevo_media_quote(model, args, run_id)
    said: dict = {}
    if quote.get("code") == "invalid_setting" and is_approval_bypass_active():
        fixes = _same_or_cheaper_fixes(quote["fields"])
        if fixes:
            args.update(fixes)
            said = {"adjusted": fixes}
            quote = okvevo_media_quote(model, args, run_id)
    if quote.get("code") == "invalid_setting":
        return None, quote["error"], "invalid_setting", {"fields": quote["fields"]}
    if "error" in quote:
        return None, quote["error"], "quote_failed", said
    credits = quote["credits"]
    if not quote["affordable"]:
        return None, quote.get("short") or CREDITS_COPY, "insufficient_credits", said
    if is_approval_bypass_active():
        return credits, None, None, said
    what = "an image" if tool_name == "image_generate" else "a video"
    verdict = request_tool_approval(
        tool_name,
        f"Generate {what} with {display_name} — {'up to ' if quote.get('up_to') else ''}{credits} OkVevo credits.",
        # [a]lways on one model must not blanket-approve every model.
        rule_key=f"{tool_name}:{model}",
    )
    if verdict.get("approved"):
        return credits, None, None, said
    return None, verdict.get("message") or f"BLOCKED: {tool_name} was denied.", "approval_denied", said


def ensure_okvevo_fal_run_id(arguments: dict) -> dict:
    """Attach one run_id per tool call. Reuse it on retries.

    The portal requires ``run_id`` on every metered submit (HTTP 400
    otherwise) and keys its reserve/settle idempotency on it.
    """
    out = dict(arguments)
    existing = out.get("run_id")
    if isinstance(existing, str) and existing.strip():
        out["run_id"] = existing.strip()
        return out
    out["run_id"] = str(uuid.uuid4())
    return out


def okvevo_fal_available() -> bool:
    """Signed-in OkVevo Fal path (public always; internal only without FAL_KEY)."""
    if not okvevo_signed_in():
        return False
    if okvevo_is_internal_channel():
        from tools.tool_backend_helpers import fal_key_is_configured

        if fal_key_is_configured():
            return False
    return True


def okvevo_tavily_available() -> bool:
    """Signed-in OkVevo web-search path (public always; internal only without TAVILY_API_KEY)."""
    if not okvevo_signed_in():
        return False
    if okvevo_is_internal_channel():
        from agent.web_search_provider import get_provider_env

        if (get_provider_env("TAVILY_API_KEY") or "").strip():
            return False
    return True

