"""D1 thin client: the request goes to OkVevo unchanged, the app waits on the server's
job and never cancels by itself; Stop asks the server; invalid settings (offline)."""

from __future__ import annotations

import base64
import json
import time

import httpx
import pytest

from plugins.okvevo import media

BASE = "https://portal.example/api/gateway"


def _jwt() -> str:
    def b64(obj):
        return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")

    return f"{b64({'alg': 'none'})}.{b64({'exp': int(time.time()) + 3600})}.sig"


@pytest.fixture
def signed_in(tmp_path, monkeypatch):
    token_file = tmp_path / "okvevo-firebase-id-token"
    token_file.write_text(_jwt())
    monkeypatch.setenv("OKVEVO_FIREBASE_ID_TOKEN_FILE", str(token_file))
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    monkeypatch.setenv("OKVEVO_WEB_ORIGIN", "https://portal.example")
    monkeypatch.delenv("OKVEVO_BUILD_CHANNEL", raising=False)
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: False)


MODELS = [{"id": "vid", "display_name": "Vid", "description": "", "type": "video",
           "modes": ["text_to_video"], "credits": 280, "sale": None}]


@pytest.fixture
def catalog(monkeypatch):
    from plugins.okvevo import media_catalog

    monkeypatch.setattr(media_catalog, "fetch_media_models", lambda **_k: MODELS)
    monkeypatch.setattr("hermes_cli.config.load_config", dict)


@pytest.fixture
def approvals(monkeypatch):
    state = {"off": False, "asked": []}
    monkeypatch.setattr("tools.approval.is_approval_bypass_active", lambda: state["off"])

    def approve(tool, reason, *, rule_key="", **_k):
        state["asked"].append(reason)
        return {"approved": True}

    monkeypatch.setattr("tools.approval.request_tool_approval", approve)
    return state


class Portal:
    """Scripted portal: quote replies by call, every other call by (method, path)."""

    def __init__(self, monkeypatch):
        self.quotes: list[tuple[int, dict]] = []
        self.quoted: list[dict] = []
        self.routes: dict[tuple[str, str], list] = {}
        self.calls: list[tuple[str, str, dict | None, float | None]] = []

        def post(url, headers=None, json=None, timeout=None):
            self.quoted.append(json)
            status, body = self.quotes.pop(0)
            return httpx.Response(status, json=body, request=httpx.Request("POST", url))

        def request(method, url, headers=None, timeout=None, **kw):
            self.calls.append((method, url, kw.get("json"), timeout))
            path = url.removeprefix(BASE).split("?")[0]
            replies = self.routes[(method, path)]
            reply = replies.pop(0) if len(replies) > 1 else replies[0]
            if isinstance(reply, Exception):
                raise reply
            status, body = reply
            return httpx.Response(status, json=body, request=httpx.Request(method, url))

        monkeypatch.setattr(httpx, "post", post)
        monkeypatch.setattr(httpx, "request", request)
        monkeypatch.setattr(httpx, "get", lambda url, **_k: httpx.Response(
            200, content=b"x" * 12, request=httpx.Request("GET", url)))

    def on(self, method, path, *replies):
        self.routes[(method, path)] = list(replies)

    def posted(self, path):
        return [c[2] for c in self.calls if c[0] == "POST" and c[1].removeprefix(BASE) == path]


@pytest.fixture
def portal(monkeypatch):
    return Portal(monkeypatch)


DONE = {"id": "job-1", "state": "completed", "credits": 280,
        "outputs": [{"url": "https://storage.example/out.mp4", "bytes": 12}]}


def test_request_goes_unchanged_and_waits_on_the_server_job(signed_in, catalog, approvals, portal):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"request_id": "vendor-id", "job_id": "job-1", "status": "IN_QUEUE"}))
    portal.on("GET", "/media/jobs/job-1",
              httpx.ConnectError("wifi off"),
              (502, {"error": {"message": "bad gateway"}}),
              (200, {"id": "job-1", "state": "running", "outputs": [], "poll_after_s": 2}),
              (200, DONE))
    slept = []
    args = {"prompt": "waves", "model": "vid", "aspect_ratio": "landscape", "duration": "8s",
            "extra": {"camera": "pan"}, "run_id": "run-1"}
    result = media.generate_media("video", args, sleep=slept.append)
    assert result["success"] is True, result
    assert result["video"].endswith("OkVevo-media-job-1-1.mp4") and result["credits"] == 280
    assert result["urls"] == ["https://storage.example/out.mp4"], "the chat shows the saved copy"
    sent = {"prompt": "waves", "aspect_ratio": "landscape", "duration": "8s", "extra": {"camera": "pan"}}
    assert portal.quoted[0] == {"model": "vid", "args": sent, "run_id": "run-1"}
    assert portal.posted("/media/queue/vid") == [{**sent, "run_id": "run-1", "approved_credits": 280}]
    waits = [c for c in portal.calls if c[0] == "GET"]
    assert len(waits) == 4, "network error and 5xx keep waiting"
    assert all(c[1].endswith(f"?wait={media.WAIT_S}") and c[3] > 120 for c in waits)
    assert 2 in slept, "honours poll_after_s"
    assert not portal.posted("/media/jobs/job-1/cancel")


def test_lost_submit_reply_is_resent_with_the_same_run_id(signed_in, catalog, approvals, portal, monkeypatch):
    monkeypatch.setenv("HERMES_SESSION_PLATFORM", "local")
    monkeypatch.setenv("HERMES_SESSION_CHAT_ID", "chat-7")
    portal.quotes = [(200, {"credits": 280, "affordable": True})] * 2
    portal.on("POST", "/media/queue/vid", httpx.ReadTimeout("reply lost"), (200, {"job_id": "job-1"}))
    portal.on("GET", "/media/jobs/job-1", (200, DONE))
    result = media.generate_media("video", {"prompt": "waves", "model": "vid", "run_id": "run-1"},
                                  sleep=lambda _s: None)
    assert result["success"] is True and result["job_id"] == "job-1", result
    submits = [c for c in portal.calls if c[0] == "POST" and c[1].endswith("/media/queue/vid")]
    assert len(submits) == 2 and submits[0][2] == submits[1][2], "every resend is the identical body"
    assert submits[0][2]["run_id"] == "run-1" and submits[0][2]["client_ref"] == {"chat_id": "chat-7"}
    assert all(c[3] > 60 for c in submits), "waits longer than the portal's own limit"

    portal.on("POST", "/media/queue/vid", httpx.ConnectError("wifi off"))
    down = media.generate_media("video", {"prompt": "waves", "model": "vid", "run_id": "run-2"},
                                sleep=lambda _s: None)
    assert down["success"] is False and down["run_id"] == "run-2" and "run-2" in down["error"]


@pytest.mark.parametrize("reply", [
    (202, {"error": {"message": "Fal submit outcome unknown; hold kept, not resubmitted"}}),
    (409, {"error": {"message": "idempotency conflict"}}),
])
def test_resent_run_id_the_portal_cannot_confirm_points_to_media_job(signed_in, catalog, approvals, portal, reply):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", reply)
    result = media.generate_media("video", {"prompt": "waves", "model": "vid", "run_id": "run-1"},
                                  sleep=lambda _s: None)
    assert result["success"] is False and result["run_id"] == "run-1"
    assert result["error_type"] == "submit_unknown" and "media_job" in result["error"]
    assert "fal" not in result["error"].lower() and "idempotency" not in result["error"]


def test_time_limit_returns_pending_and_never_cancels(signed_in, catalog, approvals, portal):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    portal.on("GET", "/media/jobs/job-1", (200, {"id": "job-1", "state": "running", "outputs": []}))
    clock = iter([0, 10, 10_000])
    result = media.generate_media("video", {"prompt": "waves", "model": "vid"},
                                  now=lambda: next(clock), sleep=lambda _s: None)
    assert result["status"] == "pending" and result["job_id"] == "job-1"
    assert not portal.posted("/media/jobs/job-1/cancel")


def test_reopened_app_follows_the_same_job_without_generating(signed_in, portal):
    portal.on("GET", "/media/jobs/job-1", (200, DONE))
    status = json.loads(media.handle_media_job({"action": "status", "job_id": "job-1"}))
    assert status["job"]["state"] == "completed" and status["job"]["outputs"][0]["url"].endswith("out.mp4")
    assert not [c for c in portal.calls if c[0] == "POST"], "a status check never submits"


def test_stop_asks_the_server_and_shows_its_answer(signed_in, catalog, approvals, portal, monkeypatch):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    portal.on("POST", "/media/jobs/job-1/cancel", (200, {"ok": True, "state": "running"}))
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: bool(portal.posted("/media/queue/vid")))
    result = media.generate_media("video", {"prompt": "waves", "model": "vid"}, sleep=lambda _s: None)
    assert result["error_type"] == "interrupted"
    assert result["error"] == media.STOP_ANSWERS["running"]
    assert result["job_id"] == "job-1", "it may still finish: the agent must follow it, not generate again"
    assert portal.posted("/media/jobs/job-1/cancel") == [None]


def test_stop_during_approval_never_submits(signed_in, catalog, approvals, portal, monkeypatch):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: True)
    result = media.generate_media("video", {"prompt": "waves", "model": "vid"})
    assert result["error_type"] == "interrupted"
    assert not portal.posted("/media/queue/vid")


def test_failure_after_submit_keeps_the_job_id(signed_in, catalog, approvals, portal):
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    portal.on("GET", "/media/jobs/job-1", (404, {"error": {"code": "not_found", "message": "No such job."}}))
    result = media.generate_media("video", {"prompt": "waves", "model": "vid"}, sleep=lambda _s: None)
    assert result["success"] is False and result["job_id"] == "job-1"


def test_portal_error_codes_keep_the_portal_message(signed_in, catalog, approvals, portal):
    held = "3,000 credits are held for generations still running. Try again when they finish."
    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (429, {"error": {"code": "credits_held", "message": held}}))
    result = media.generate_media("video", {"prompt": "waves", "model": "vid"})
    assert result["error"] == held and result["error_type"] == "credits_held"
    assert "job_id" not in result


def test_server_messages_are_shown_as_they_are(signed_in, catalog, approvals, portal):
    short = "4,500 credits are reserved for generations still running. Please try again shortly."
    portal.quotes = [(200, {"credits": 280, "affordable": False, "credits_short": {"message": short}})]
    assert media.generate_media("video", {"prompt": "waves", "model": "vid"})["error"] == short

    portal.quotes = [(200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    portal.on("GET", "/media/jobs/job-1", (200, {"id": "job-1", "state": "failed", "outputs": [], "error": {
        "code": "content_rejected", "message": "This prompt was refused. No credits were used."}}))
    failed = media.generate_media("video", {"prompt": "waves", "model": "vid"}, sleep=lambda _s: None)
    assert failed["error"] == "This prompt was refused. No credits were used."
    assert failed["error_type"] == "content_rejected"


def _invalid(field, got, suggested):
    return (400, {"error": {"code": "invalid_setting", "message": "Some settings are not available for this model.",
                            "fields": [{"field": field, "reason": "not_allowed", "got": got, "suggested": suggested}]}})


def test_invalid_setting_with_approvals_off_takes_only_same_or_cheaper(signed_in, catalog, approvals, portal):
    approvals["off"] = True
    portal.quotes = [_invalid("duration", 30, 10), (200, {"credits": 280, "affordable": True})]
    portal.on("POST", "/media/queue/vid", (200, {"job_id": "job-1"}))
    portal.on("GET", "/media/jobs/job-1", (200, DONE))
    result = media.generate_media("video", {"prompt": "waves", "model": "vid", "duration": 30}, sleep=lambda _s: None)
    assert result["success"] is True and result["adjusted"] == {"duration": 10}
    assert portal.quoted[1]["args"]["duration"] == 10
    assert portal.posted("/media/queue/vid")[0]["duration"] == 10

    portal.calls.clear()
    portal.quotes = [_invalid("duration", 3, 5)]
    dearer = media.generate_media("video", {"prompt": "waves", "model": "vid", "duration": 3})
    assert dearer["error_type"] == "invalid_setting" and dearer["fields"][0]["suggested"] == 5
    assert not portal.calls, "a dearer suggestion is asked about, never submitted"


def test_invalid_setting_with_approvals_on_goes_back_to_the_user(signed_in, catalog, approvals, portal):
    portal.quotes = [_invalid("duration", 30, 10)]
    result = media.generate_media("video", {"prompt": "waves", "model": "vid", "duration": 30})
    assert result["error_type"] == "invalid_setting" and result["fields"][0]["suggested"] == 10
    assert not approvals["asked"] and not portal.calls


def test_local_file_inside_extra_is_uploaded(signed_in, monkeypatch, tmp_path):
    monkeypatch.setenv("TERMINAL_ENV", "local")
    clip = tmp_path / "a.mp3"
    clip.write_bytes(b"ID3" + b"\0" * 32)
    args = {"prompt": "p", "extra": {"voice": {"audio_url": str(clip)}, "style": "calm"}}
    with pytest.raises(media.MediaRunError) as err:
        media.upload_local_files(args, None, rights_confirmed=False)
    assert err.value.error_type == "rights_confirmation_required"
    monkeypatch.setattr(media, "_upload_data_url", lambda url: f"drama-upload://{url[:10]}")
    out = media.upload_local_files(args, None, rights_confirmed=True)
    assert out["extra"] == {"voice": {"audio_url": "drama-upload://data:audio"}, "style": "calm"}
    assert args["extra"]["voice"]["audio_url"] == str(clip), "the caller's args are not changed"


def test_media_job_list_and_download(signed_in, portal, monkeypatch, tmp_path):
    portal.on("GET", "/media/jobs", (200, {"jobs": [DONE], "next": None}))
    listed = json.loads(media.handle_media_job({"action": "list"}))
    assert [j["id"] for j in listed["jobs"]] == ["job-1"]

    portal.on("GET", "/media/jobs/job-1", (200, DONE))
    monkeypatch.setattr(media.media_sync, "media_dir", lambda: tmp_path)
    got = json.loads(media.handle_media_job({"action": "download", "job_id": "job-1"}))
    assert got["files"] == [str(tmp_path / "OkVevo-media-job-1-1.mp4")]
    assert (tmp_path / "OkVevo-media-job-1-1.mp4").read_bytes() == b"x" * 12
