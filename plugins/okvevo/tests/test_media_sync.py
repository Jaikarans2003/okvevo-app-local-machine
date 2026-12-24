"""D2: finished generations reach the user once — after a force-quit, Wi-Fi off, sign out and
back in — a late-committed row is still found, a deleted chat leaves the file in Artifacts,
and one account never sees another's jobs (offline, fake portal)."""

from __future__ import annotations

import base64
import json
from datetime import UTC, datetime, timedelta

import httpx
import pytest

from plugins.okvevo import media, media_sync

T0 = datetime(2026, 12, 24, 10, 0, tzinfo=UTC)


def _token(uid: str) -> str:
    body = base64.urlsafe_b64encode(json.dumps({"user_id": uid, "exp": 4102444800}).encode()).decode().rstrip("=")
    return f"h.{body}.s"


def _iso(seconds: float) -> str:
    return (T0 + timedelta(seconds=seconds)).isoformat().replace("+00:00", "Z")


class Portal:
    """GET /media/jobs with the server's rules: per account, changed after the cursor, oldest first."""

    def __init__(self):
        self.rows: dict[str, list[dict]] = {}
        self.offline = False
        self.uid = "u1"

    def job(self, uid, job_id, at, state="completed", chat="chat-1"):
        row = {"id": job_id, "state": state, "client_ref": {"chat_id": chat} if chat else None,
               "created_at": _iso(at), "updated_at": _iso(at), "available_until": None,
               "outputs": [{"url": f"https://storage.example/{job_id}.png?sig=1", "bytes": 3}]
               if state == "completed" else []}
        self.rows[uid] = [r for r in self.rows.get(uid, []) if r["id"] != job_id] + [row]
        return row

    def request(self, method, url, params=None, **_kw):
        if self.offline:
            raise httpx.ConnectError("wifi off")
        assert method == "GET" and url.endswith("/media/jobs")
        after = (params or {}).get("after")
        at, job_id = (base64.urlsafe_b64decode(after + "=" * (-len(after) % 4)).decode().split("|")
                      if after else ("", ""))
        key = (datetime.fromisoformat(at), job_id) if at else None
        rows = sorted(self.rows.get(self.uid, []), key=lambda r: (r["updated_at"], r["id"]))
        rows = [r for r in rows if key is None
                or (datetime.fromisoformat(r["updated_at"]), r["id"]) > key]
        nxt = None if len(rows) <= 2 else base64.urlsafe_b64encode(
            f"{rows[1]['updated_at']}|{rows[1]['id']}".encode()).decode()
        return httpx.Response(200, json={"jobs": rows[:2], "next": nxt}, request=httpx.Request(method, url))


@pytest.fixture
def portal(monkeypatch, tmp_path):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    p = Portal()
    monkeypatch.setattr(media, "_request", p.request)
    p.refreshes = 0

    def ensure(**_k):
        p.refreshes += 1
        return _token(p.uid)

    monkeypatch.setattr("plugins.okvevo.gateway.ensure_okvevo_id_token", ensure)
    monkeypatch.setattr("plugins.okvevo.gateway.read_okvevo_id_token", lambda: _token(p.uid))
    monkeypatch.setenv("OKVEVO_WEB_ORIGIN", "https://portal.example")
    monkeypatch.setattr(httpx, "get", lambda url, **_k: httpx.Response(200, content=b"png",
                                                                        request=httpx.Request("GET", url)))
    return p


@pytest.fixture
def chats(monkeypatch):
    posted: list[tuple[str, str]] = []
    gone: set[str] = set()

    def deliver(_home, chat_id, text, **_k):
        if chat_id in gone:
            return f"local chat {chat_id}: unknown"
        posted.append((chat_id, text))
        return None

    monkeypatch.setattr("gateway.session_cron.deliver_to_local_chat", deliver)
    return posted, gone


def test_force_quit_wifi_off_and_sign_out_deliver_once(portal, chats):
    posted, _gone = chats
    portal.job("u1", "job-a", 0)
    media_sync.start_account("u1", now=T0)
    assert media_sync.sync_round("u1") is False
    assert len(posted) == 1 and posted[0][0] == "chat-1"
    saved = media_sync.media_dir() / "OkVevo-2026-12-24-job-a-1.png"
    assert saved.read_bytes() == b"png" and f"MEDIA:{saved}" in posted[0][1]
    assert not list(media_sync.media_dir().glob("*.part")), "temp files are renamed"

    media_sync.sync_round("u1")  # app force-quit and reopened: state is on disk
    portal.offline = True  # Wi-Fi off for 10 minutes
    with pytest.raises(httpx.ConnectError):
        media_sync.sync_round("u1")
    portal.offline = False
    portal.job("u1", "job-b", 30)
    media_sync.sync_round("u1")
    media_sync.sync_round("u1")  # sign out and back in: another round
    assert [text.count("MEDIA:") for _c, text in posted] == [1, 1], "each job delivered once"


def test_row_committed_late_is_delivered_next_round(portal, chats):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-new", 100)
    media_sync.sync_round("u1")
    portal.job("u1", "job-late", 40)  # committed after the round, with an older time
    media_sync.sync_round("u1")
    assert sorted(c for c, _t in posted) == ["chat-1", "chat-1"]
    assert "job-late" in posted[1][1]


def test_running_job_keeps_the_fast_cadence_until_it_finishes(portal, chats):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-v", 10, state="running")
    assert media_sync.sync_round("u1") is True
    assert media_sync.sync_round("u1") is True, "still open though the cursor passed it"
    portal.job("u1", "job-v", 200)
    assert media_sync.sync_round("u1") is False and len(posted) == 1


def test_deleted_chat_leaves_the_file_for_artifacts(portal, chats):
    posted, gone = chats
    gone.add("chat-gone")
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-x", 10, chat="chat-gone")
    media_sync.sync_round("u1")
    media_sync.sync_round("u1")
    assert posted == []
    assert (media_sync.media_dir() / "OkVevo-2026-12-24-job-x-1.png").exists()
    assert media_sync.delivered("job-x"), "not retried into a chat that is gone"


def test_each_account_has_its_own_cursor(portal, chats):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-1", 500)
    media_sync.sync_round("u1")
    portal.uid = "u2"
    media_sync.start_account("u2", now=T0)
    portal.job("u2", "job-2", 60)
    media_sync.sync_round("u2")
    assert [t for _c, t in posted if "job-2" in t], "u2's job is not hidden by u1's cursor"
    assert not [t for _c, t in posted[1:] if "job-1" in t], "u2 never gets u1's job"


def test_a_new_account_does_not_flood_old_chats(portal, chats):
    posted, _gone = chats
    portal.job("u1", "job-old", 0)
    media_sync.start_account("u1", now=T0 + timedelta(days=2))
    media_sync.sync_round("u1")
    assert posted == [], "past generations are listed in Artifacts, not posted again"


def test_loop_works_only_for_the_chat_owner_and_right_after_sign_in(portal, chats, monkeypatch):
    rounds = []
    monkeypatch.setattr(media_sync, "sync_round", lambda uid: rounds.append(uid) or False)
    owned = {"yes": False}
    clock = {"t": 0.0}
    loop = media_sync.SyncLoop(owned=lambda: owned["yes"], clock=lambda: clock["t"])
    assert loop.step() is False and rounds == []
    owned["yes"] = True
    assert loop.step() is True and rounds == ["u1"]
    clock["t"] = 100
    assert loop.step() is False, "idle: every 5 minutes"
    clock["t"] = 301
    assert loop.step() is True
    portal.uid = "u2"  # signed out and in as another account: at once
    assert loop.step() is True and rounds[-1] == "u2"


def test_app_that_waited_keeps_the_file_and_sync_skips_it(portal, chats, monkeypatch):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    job = portal.job("u1", "job-w", 10)
    paths, first = media_sync.keep(job)
    assert first and paths == [str(media_sync.media_dir() / "OkVevo-2026-12-24-job-w-1.png")]
    media_sync.sync_round("u1")
    assert posted == []


def test_server_ids_cannot_escape_the_media_folder(portal):
    with pytest.raises(ValueError):
        media_sync.keep({"id": "../../etc", "outputs": [], "created_at": _iso(0)})


def _downloads(monkeypatch, fail: set[str]):
    got: list[str] = []

    def get(url, **_k):
        got.append(url)
        status = 500 if any(f"/{j}." in url for j in fail) else 200
        return httpx.Response(status, content=b"png", request=httpx.Request("GET", url))

    monkeypatch.setattr(httpx, "get", get)
    return got


def test_failed_download_keeps_the_cursor_behind_it(portal, chats, monkeypatch):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-a", 10)
    portal.job("u1", "job-b", 20)
    portal.job("u1", "job-c", 30)
    fail = {"job-b"}
    _downloads(monkeypatch, fail)
    with pytest.raises(OSError):
        media_sync.sync_round("u1")
    assert [("job-a" in t) for _c, t in posted] == [True]
    fail.clear()
    media_sync.sync_round("u1")
    media_sync.sync_round("u1")
    assert sorted(t.split("-2026-12-24-")[1].split("-1")[0] for _c, t in posted) == ["job-a", "job-b", "job-c"]


def test_crash_between_saving_and_claiming_posts_once_without_downloading_again(portal, chats, monkeypatch):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    job = portal.job("u1", "job-s", 10)
    got = _downloads(monkeypatch, set())
    media_sync._save(job)  # file saved, then the app died before the claim
    media_sync.sync_round("u1")
    media_sync.sync_round("u1")
    assert len(posted) == 1 and len(got) == 1


def test_a_job_that_never_downloads_stops_blocking_later_jobs(portal, chats, monkeypatch):
    posted, _gone = chats
    media_sync.start_account("u1", now=T0)
    portal.job("u1", "job-bad", 10)
    portal.job("u1", "job-ok", 20)
    _downloads(monkeypatch, {"job-bad"})
    for _ in range(media_sync.GIVE_UP_AFTER - 1):
        with pytest.raises(OSError):
            media_sync.sync_round("u1")
    assert posted == []
    media_sync.sync_round("u1")
    media_sync.sync_round("u1")  # the next round re-reads the last 5 minutes: still not blocked
    assert len(posted) == 1 and "job-ok" in posted[0][1]
    assert not media_sync.delivered("job-bad"), "still listed in Artifacts from the portal"


def test_loop_reads_the_account_without_refreshing_the_token_between_rounds(portal, monkeypatch):
    monkeypatch.setattr(media_sync, "sync_round", lambda uid: False)
    clock = {"t": 0.0}
    loop = media_sync.SyncLoop(owned=lambda: True, clock=lambda: clock["t"])
    loop.step()
    for t in range(5, 300, 5):
        clock["t"] = t
        loop.step()
    assert portal.refreshes == 0
