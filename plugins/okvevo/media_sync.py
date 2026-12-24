"""Finished OkVevo generations reach the user once, even when the app was closed mid-job.

Works only in the process that owns this profile's local chats (``owner_for_home``): at
start, right after sign-in, every 30 s while a job is open and every 5 min otherwise. Each
round lists the account's jobs changed since its cursor, starting 5 extra minutes back so a
row that committed late is still found. Each finished file is saved under the profile's
media folder and posted as a ``MEDIA:`` note into the chat that asked for it (or left for
Artifacts when that chat is gone). A claim file per job makes that happen once; the cursor
only moves past a job once its files are saved.
"""

from __future__ import annotations

import base64
import json
import logging
import os
import re
import tempfile
import threading
import time
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any, Callable, Optional
from urllib.parse import urlparse

from plugins.okvevo import gateway

logger = logging.getLogger(__name__)

OPEN_EVERY_S = 30
IDLE_EVERY_S = 300
REWIND_S = 300
# A file that fails this many rounds in a row (about 10 min) stops holding back later jobs;
# it is still listed in Artifacts from the portal.
GIVE_UP_AFTER = 20
_TICK_S = 5
_SAFE_ID = re.compile(r"[A-Za-z0-9_-]{1,80}")
_keep_lock = threading.Lock()


def media_dir() -> Path:
    from hermes_constants import get_hermes_home

    folder = get_hermes_home() / "okvevo-media"
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def _safe(value: Any) -> str:
    if not isinstance(value, str) or not _SAFE_ID.fullmatch(value):
        raise ValueError(f"unexpected id from OkVevo: {value!r}")
    return value


def account() -> Optional[str]:
    token = gateway.read_okvevo_id_token()
    claims = gateway.id_token_claims(token) if token else {}
    uid = claims.get("user_id") or claims.get("sub")
    return _safe(uid) if isinstance(uid, str) and uid else None


# --- one delivery per job -------------------------------------------------------------------------

def _claim_path(job_id: str) -> Path:
    return media_dir() / ".delivered" / _safe(job_id)


def delivered(job_id: str) -> bool:
    return _claim_path(job_id).exists()


def _save(job: dict[str, Any]) -> list[str]:
    """Each output → ``OkVevo-<day>-<job>-<n>.<ext>``: download to a temp file, check the size,
    rename. A file already saved is kept.

    ponytail: the whole file is held in memory while downloading; stream it if outputs grow
    past a few hundred MB."""
    import httpx

    job_id = _safe(job.get("id"))
    day = str(job.get("created_at") or "")[:10] or "media"
    folder = media_dir()
    paths = []
    for n, out in enumerate(job.get("outputs") or [], start=1):
        ext = os.path.splitext(urlparse(out["url"]).path)[1].lower()
        ext = ext if re.fullmatch(r"\.[a-z0-9]{1,5}", ext) else ""
        path = folder / f"OkVevo-{_safe(day)}-{job_id}-{n}{ext}"
        if not path.exists():
            res = httpx.get(out["url"], timeout=300.0, follow_redirects=True)
            if res.status_code != 200:
                raise OSError(f"download failed (HTTP {res.status_code})")
            if out.get("bytes") and len(res.content) != out["bytes"]:
                raise OSError("download was cut short")
            fd, tmp = tempfile.mkstemp(dir=folder, suffix=".part")
            try:
                with os.fdopen(fd, "wb") as fh:
                    fh.write(res.content)
                os.replace(tmp, path)
            except BaseException:
                Path(tmp).unlink(missing_ok=True)
                raise
        paths.append(str(path))
    return paths


def keep(job: dict[str, Any]) -> tuple[list[str], bool]:
    """Save the job's files and claim it. ``True`` only for the one call that claimed it."""
    with _keep_lock:
        paths = _save(job)
        claim = _claim_path(job["id"])
        claim.parent.mkdir(exist_ok=True)
        try:
            os.close(os.open(claim, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600))
        except FileExistsError:
            return paths, False
        return paths, True


def deliver(job: dict[str, Any]) -> None:
    if delivered(job["id"]):
        return
    paths, first = keep(job)
    ref = job.get("client_ref")
    chat = ref.get("chat_id") if isinstance(ref, dict) else None
    if not (first and paths and isinstance(chat, str) and chat):
        return
    from gateway.session_cron import deliver_to_local_chat
    from hermes_constants import get_hermes_home

    note = "Your OkVevo generation is ready:\n" + "\n".join(f"MEDIA:{p}" for p in paths)
    error = deliver_to_local_chat(get_hermes_home(), chat, note)
    if error:
        logger.info("okvevo media %s not posted (%s); it stays in Artifacts", job["id"], error)


# --- the round ------------------------------------------------------------------------------------

def _state_path(uid: str) -> Path:
    return media_dir() / f".sync-{_safe(uid)}.json"


def _load(uid: str) -> dict[str, Any]:
    try:
        state = json.loads(_state_path(uid).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return state if isinstance(state, dict) else {}


def _store(uid: str, state: dict[str, Any]) -> None:
    path = _state_path(uid)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(state), encoding="utf-8")
    os.replace(tmp, path)


def _cursor(at: datetime, job_id: str) -> str:
    """The portal's list cursor: base64url of ``<time>|<job id>``."""
    return base64.urlsafe_b64encode(f"{at.isoformat()}|{job_id}".encode()).decode().rstrip("=")


def _when(iso: str) -> datetime:
    return datetime.fromisoformat(iso)


def start_account(uid: str, *, now: Optional[datetime] = None) -> None:
    """A new account on this computer starts at now; older generations are listed in Artifacts."""
    if not _load(uid).get("at"):
        _store(uid, {"at": (now or datetime.now(UTC)).isoformat(), "open": []})


def sync_round(uid: str) -> bool:
    """One pass over the account's changed jobs. True while any job is still running."""
    from plugins.okvevo import media

    state = _load(uid)
    open_ids = set(state.get("open") or [])
    after: Optional[str] = _cursor(_when(state["at"]) - timedelta(seconds=REWIND_S), "0") if state.get("at") else None
    url = f"{gateway.okvevo_gateway_base_url()}/media/jobs"
    while True:
        res = media._request("GET", url, params={"after": after} if after else None)
        if res.status_code != 200:
            raise media._portal_error(res)
        page = res.json()
        for job in page.get("jobs") or []:
            if job.get("state") == "running":
                open_ids.add(job["id"])
            else:
                open_ids.discard(job["id"])
                if job.get("state") == "completed":
                    fails = state.setdefault("fails", {})
                    if fails.get(job["id"], 0) < GIVE_UP_AFTER:
                        try:
                            deliver(job)  # raises when the file can't be saved: the cursor stays before it
                            fails.pop(job["id"], None)
                        except Exception:
                            fails[job["id"]] = fails.get(job["id"], 0) + 1
                            if fails[job["id"]] < GIVE_UP_AFTER:
                                _store(uid, state)
                                raise
                            logger.warning("okvevo media %s: file failed %d times; left for Artifacts",
                                           job["id"], fails[job["id"]])
            if not state.get("at") or _when(job["updated_at"]) > _when(state["at"]):
                state["at"] = job["updated_at"]
            state["open"] = sorted(open_ids)
            _store(uid, state)
        after = page.get("next")
        if not after:
            return bool(open_ids)


# --- the loop -------------------------------------------------------------------------------------

def _owns_chats() -> bool:
    from gateway.session_cron import owner_for_home
    from hermes_constants import get_hermes_home

    return owner_for_home(get_hermes_home()) is not None


class SyncLoop:
    def __init__(self, *, owned: Callable[[], bool] = _owns_chats, clock: Callable[[], float] = time.monotonic):
        self._owned, self._clock = owned, clock
        self._uid: Optional[str] = None
        self._next_at = 0.0

    def step(self) -> bool:
        """Run a round when due; a new sign-in (or another account) runs one at once."""
        uid = account() if self._owned() else None
        if uid is None or (uid == self._uid and self._clock() < self._next_at):
            self._uid = uid
            return False
        self._uid = uid
        start_account(uid)
        try:
            still_open = sync_round(uid)
        except Exception as exc:
            logger.info("okvevo media sync: %s", exc)
            still_open = True  # try again soon
        self._next_at = self._clock() + (OPEN_EVERY_S if still_open else IDLE_EVERY_S)
        return True


_started = False


def start_in_background() -> None:
    global _started
    if _started:
        return
    _started = True
    loop = SyncLoop()

    def run() -> None:
        while True:
            try:
                loop.step()
            except Exception as exc:
                logger.debug("okvevo media sync step: %s", exc)
            time.sleep(_TICK_S)

    threading.Thread(target=run, name="okvevo-media-sync", daemon=True).start()
