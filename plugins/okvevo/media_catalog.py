"""OkVevo media catalog — ``GET {gateway}/media/models``, disk-cached 10 minutes.

One catalog for the ``media_models`` tool, ``image_generate`` / ``video_generate``
and the desktop model picker, so new portal models appear without an app
rebuild. Rows carry no vendor fields (the portal strips them). Revalidates with
ETag; a failed refresh serves the last good copy.
"""

from __future__ import annotations

import difflib
import json
import os
import logging
import re
import threading
import time
from pathlib import Path
from typing import Any, Optional

logger = logging.getLogger(__name__)

CACHE_TTL_S = 600
ASK_EACH_TIME = "ask"
_CONFIG_SECTION = {"image": "image_gen", "video": "video_gen"}

_lock = threading.Lock()


class MediaCatalogUnavailable(Exception):
    """No catalog: signed out, or the portal failed and nothing is cached."""


def _cache_path() -> Path:
    from hermes_constants import get_hermes_home

    return Path(get_hermes_home()) / "cache" / "okvevo-media-models.json"


def _read_cache() -> Optional[dict[str, Any]]:
    try:
        data = json.loads(_cache_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if not isinstance(data, dict) or not isinstance(data.get("models"), list):
        return None
    return data


def _write_cache(models: list, etag: str, now: float) -> None:
    path = _cache_path()
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(f".{os.getpid()}.tmp")
        tmp.write_text(json.dumps({"fetched_at": now, "etag": etag, "models": models}), encoding="utf-8")
        tmp.replace(path)
    except OSError as exc:
        logger.warning("okvevo media catalog cache write failed: %s", exc)


def _get(url: str, token: str, etag: str):
    import httpx

    from plugins.okvevo.gateway import okvevo_portal_headers

    headers = okvevo_portal_headers(token)
    if etag:
        headers["If-None-Match"] = etag
    return httpx.get(url, headers=headers, timeout=10.0)


def fetch_media_models(*, force: bool = False, now: Optional[float] = None) -> list[dict[str, Any]]:
    """Every active image/video model. ``force`` skips the TTL (refresh on demand)."""
    from plugins.okvevo.gateway import ensure_okvevo_id_token, okvevo_gateway_base_url

    now = time.time() if now is None else now
    with _lock:
        cached = _read_cache()
        if cached and not force and now - float(cached.get("fetched_at") or 0) < CACHE_TTL_S:
            return cached["models"]
        stale = cached["models"] if cached else None
        token = ensure_okvevo_id_token()
        if not token:
            raise MediaCatalogUnavailable("Sign in to OkVevo to see image and video models.")
        etag = str(cached.get("etag") or "") if cached else ""
        try:
            url = f"{okvevo_gateway_base_url()}/media/models"
            res = _get(url, token, etag)
            if res.status_code in (401, 403):
                refreshed = ensure_okvevo_id_token(force=True)
                if refreshed and refreshed != token:
                    res = _get(url, refreshed, etag)
            if res.status_code == 304 and stale is not None:
                _write_cache(stale, etag, now)
                return stale
            if res.status_code == 200:
                models = res.json().get("data")
                if isinstance(models, list):
                    _write_cache(models, res.headers.get("etag") or "", now)
                    return models
            logger.warning("okvevo media catalog HTTP %s", res.status_code)
        except Exception as exc:
            logger.warning("okvevo media catalog fetch failed: %s", exc)
        if stale is not None:
            return stale
        raise MediaCatalogUnavailable("The OkVevo model catalog is unavailable right now. Try again shortly.")


def refresh_in_background() -> None:
    """App start: warm the cache without blocking plugin registration."""

    def _run() -> None:
        try:
            fetch_media_models(force=True)
        except Exception as exc:
            logger.debug("okvevo media catalog warm-up skipped: %s", exc)

    threading.Thread(target=_run, name="okvevo-media-catalog", daemon=True).start()


def models_of(
    media_type: Optional[str] = None, *, mode: Optional[str] = None,
    query: Optional[str] = None, force: bool = False,
) -> list[dict[str, Any]]:
    q = (query or "").strip().lower()
    out = []
    for m in fetch_media_models(force=force):
        if media_type and m.get("type") != media_type:
            continue
        modes = m.get("modes") or []
        if mode and mode not in modes and not (mode == "edit" and "image_edit" in modes):
            continue
        if q and not any(q in str(m.get(k) or "").lower() for k in ("id", "display_name", "description")):
            continue
        out.append(m)
    return out


def find_model(model_id: str, media_type: Optional[str] = None) -> Optional[dict[str, Any]]:
    wanted = (model_id or "").strip()
    return next((m for m in models_of(media_type) if m.get("id") == wanted), None)


def closest_models(model_id: str, media_type: Optional[str] = None, n: int = 3) -> list[str]:
    ids = [str(m.get("id")) for m in models_of(media_type)]
    return difflib.get_close_matches((model_id or "").strip().lower(), ids, n=n, cutoff=0.3)


def legacy_canonical_id(value: str) -> str:
    """Old Fal endpoint id → canonical id (same rule as the portal's catalog sync)."""
    text = re.sub(r"^fal(-ai)?/", "", (value or "").strip(), flags=re.IGNORECASE)
    return re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()


def lookup(model_id: str, media_type: str) -> Optional[dict]:
    """Exact id first, then the canonical slug of a legacy/display value (same rule everywhere)."""
    return find_model(model_id, media_type) or find_model(legacy_canonical_id(model_id), media_type)


def configured_default(media_type: str) -> Optional[dict]:
    """The user's own default model row, only while it is still an active catalog model."""
    from hermes_cli.config import load_config

    section = (load_config() or {}).get(_CONFIG_SECTION[media_type])
    raw = section.get("model") if isinstance(section, dict) else None
    if not isinstance(raw, str) or not raw.strip() or raw.strip() == ASK_EACH_TIME:
        return None
    try:
        return lookup(raw.strip(), media_type)
    except MediaCatalogUnavailable:
        return None


def call_mode(media_type: str, args: dict[str, Any]) -> str:
    if media_type == "image":
        return "edit" if args.get("image_refs") else "text_to_image"
    for key, mode in (("image_refs", "image_to_video"), ("start_image", "image_to_video"),
                      ("video_refs", "video_to_video"), ("audio_refs", "audio_to_video")):
        if args.get(key):
            return mode
    return "text_to_video"


def public_row(m: dict[str, Any]) -> dict[str, Any]:
    """What the agent sees for one model (one credit number; sale only when present)."""
    row = {k: m.get(k) for k in ("id", "display_name", "description", "type", "kind", "modes", "credits")}
    if m.get("sale"):
        row["sale"] = m["sale"]
    return row
