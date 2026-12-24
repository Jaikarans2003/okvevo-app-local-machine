"""OkVevo image/video tools — registration, model choice, spend gate, request pass-through (offline)."""

from __future__ import annotations

import base64
import json
import time

import pytest

from plugins.okvevo import media
from plugins.okvevo import register


def _jwt() -> str:
    def b64(obj):
        return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")

    return f"{b64({'alg': 'none'})}.{b64({'exp': int(time.time()) + 3600})}.sig"


@pytest.fixture
def signed_in(tmp_path, monkeypatch):
    token_file = tmp_path / "okvevo-firebase-id-token"
    token_file.write_text(_jwt())
    monkeypatch.setenv("OKVEVO_FIREBASE_ID_TOKEN_FILE", str(token_file))
    monkeypatch.setenv("OKVEVO_WEB_ORIGIN", "https://portal.example")
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    monkeypatch.delenv("OKVEVO_BUILD_CHANNEL", raising=False)
    return token_file


class _FakeCtx:
    def __init__(self):
        self.web = []
        self.image = []
        self.video = []
        self.redaction = []
        self.hooks = []

    def register_web_search_provider(self, p):
        self.web.append(p)

    def register_image_gen_provider(self, p):
        self.image.append(p)

    def register_video_gen_provider(self, p):
        self.video.append(p)

    def register_redaction_patterns(self, patterns):
        self.redaction.extend(patterns)
        return len(patterns)

    def register_hook(self, name, cb):
        self.hooks.append((name, cb))

    def register_cli_command(self, name, _help, setup_fn, handler_fn, description=""):
        self.cli_command = name

    def register_tool(self, name, toolset, schema, handler, check_fn=None, emoji="", override=False, **_k):
        self.tools = getattr(self, "tools", {})
        self.tools[name] = {"toolset": toolset, "schema": schema, "override": override}


def test_register_wires_everything(monkeypatch):
    monkeypatch.setattr("plugins.okvevo.media_catalog.refresh_in_background", lambda: None)
    ctx = _FakeCtx()
    register(ctx)
    assert ctx.tools["image_generate"] == {
        "toolset": "image_gen", "schema": media.tool_schema("image"), "override": True}
    assert ctx.tools["video_generate"]["toolset"] == "video_gen" and ctx.tools["video_generate"]["override"]
    assert not ctx.tools["media_models"]["override"]
    assert "model" in ctx.tools["image_generate"]["schema"]["parameters"]["properties"]
    assert [p.name for p in ctx.web] == ["okvevo"]
    assert [p.name for p in ctx.image] == ["okvevo"]
    assert [p.name for p in ctx.video] == ["okvevo"]
    assert ctx.redaction, "JWT redaction pattern missing"
    assert ctx.hooks and ctx.hooks[0][0] == "transform_api_error_classification"
    assert ctx.cli_command == "okvevo-ensure-credentials"


def test_jwt_redaction_pattern_matches():
    import re

    from plugins.okvevo import _JWT_PATTERN

    # Realistic shape: Firebase ID token signatures are 300+ chars.
    realistic = f"{_jwt()}nature-padding-to-realistic-length"
    assert re.search(_JWT_PATTERN, f"Authorization: Bearer {realistic}")
    assert not re.search(_JWT_PATTERN, "plain text, no token here")


MODELS = [
    {"id": "flux-2-klein-9b", "display_name": "Flux Klein", "description": "fast", "type": "image",
     "modes": ["text_to_image"], "credits": 40, "sale": None},
    {"id": "nano-banana-pro-edit", "display_name": "Nano Banana Edit", "description": "edits", "type": "image",
     "modes": ["edit"], "credits": 120, "sale": None},
    {"id": "seedream-v4", "display_name": "Seedream", "description": "", "type": "image",
     "modes": ["text_to_image"], "credits": 60, "sale": {"was_price_credits": 80, "now_price_credits": 60,
                                                          "ends_at": None, "countdown": False}},
    {"id": "kling-video-v3", "display_name": "Kling", "description": "", "type": "video",
     "modes": ["image_to_video"], "credits": 900, "sale": None},
]


@pytest.fixture
def catalog(monkeypatch, tmp_path):
    from plugins.okvevo import media_catalog

    monkeypatch.setattr(media_catalog, "fetch_media_models", lambda **_k: MODELS)
    monkeypatch.setattr("hermes_cli.config.load_config", dict)
    return media_catalog


@pytest.fixture
def no_approval(monkeypatch):
    monkeypatch.setattr("tools.approval.is_approval_bypass_active", lambda: False)
    asked = []

    def approve(tool, reason, *, rule_key="", **_k):
        asked.append((tool, reason, rule_key))
        return {"approved": True}

    monkeypatch.setattr("tools.approval.request_tool_approval", approve)
    return asked


def _quote(monkeypatch, body, status=200):
    import httpx

    seen = {}

    def post(url, headers=None, json=None, timeout=None):
        seen.update(url=url, json=json)
        return httpx.Response(status, json=body, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "post", post)
    return seen


def _no_submit(monkeypatch):
    monkeypatch.setattr(media, "run_media", lambda *a, **k: pytest.fail("must not submit"))


def test_signed_out_is_auth_error(monkeypatch):
    monkeypatch.delenv("OKVEVO_FIREBASE_ID_TOKEN_FILE", raising=False)
    for provider in (media._build_image_provider(), media._build_video_provider()):
        assert not provider.is_available()
        result = provider.generate("a cat")
        assert result["success"] is False and result["error_type"] == "auth_required"


def test_no_model_and_no_default_asks_without_spending(signed_in, catalog, no_approval, monkeypatch):
    _no_submit(monkeypatch)
    monkeypatch.setattr("plugins.okvevo.gateway.okvevo_media_quote", lambda *a: pytest.fail("must not quote"))
    result = media.generate_media("image", {"prompt": "a cat"})
    assert result["error_type"] == "model_choice_required"
    assert [o["id"] for o in result["options"]] == ["flux-2-klein-9b", "seedream-v4"]
    assert result["options"][1]["sale"]["now_price_credits"] == 60
    assert not no_approval
    edit = media.generate_media("image", {"prompt": "fix it", "image_refs": ["https://x/a.png"]})
    assert [o["id"] for o in edit["options"]] == ["nano-banana-pro-edit"]


def test_ask_default_still_asks_and_legacy_default_resolves(signed_in, catalog, monkeypatch):
    monkeypatch.setattr("hermes_cli.config.load_config", lambda: {"image_gen": {"model": "ask"}})
    row, problem = media.resolve_model("image", None, "text_to_image")
    assert row is None and problem["error_type"] == "model_choice_required"
    monkeypatch.setattr("hermes_cli.config.load_config",
                        lambda: {"image_gen": {"model": "fal-ai/flux-2/klein/9b"}})
    row, problem = media.resolve_model("image", None, "text_to_image")
    assert problem is None and row["id"] == "flux-2-klein-9b"
    monkeypatch.setattr("hermes_cli.config.load_config", lambda: {"image_gen": {"model": "retired-model"}})
    assert media.resolve_model("image", None, "text_to_image")[0] is None


def test_unknown_model_returns_closest(signed_in, catalog, monkeypatch):
    _no_submit(monkeypatch)
    result = media.generate_media("image", {"prompt": "a cat", "model": "flux-klein-9b"})
    assert result["error_type"] == "unknown_model"
    assert result["closest"][0] == "flux-2-klein-9b"


def test_failed_quote_never_prompts(signed_in, catalog, no_approval, monkeypatch):
    _no_submit(monkeypatch)
    _quote(monkeypatch, {"error": {"message": "boom"}}, status=502)
    result = media.generate_media("image", {"prompt": "a cat", "model": "flux-2-klein-9b"})
    assert result["error"] == "Couldn't price this model right now — try again or pick another model"
    assert result["error_type"] == "quote_failed"
    assert not no_approval


def test_quote_400_keeps_the_portal_reason(signed_in, catalog, no_approval, monkeypatch):
    _no_submit(monkeypatch)
    _quote(monkeypatch, {"error": {"message": "this model does not accept video_refs"}}, status=400)
    result = media.generate_media("image", {"prompt": "a cat", "model": "flux-2-klein-9b"})
    assert result["error"] == "this model does not accept video_refs" and not no_approval


def test_unaffordable_blocks_before_approval(signed_in, catalog, no_approval, monkeypatch):
    from plugins.okvevo.errors import CREDITS_COPY

    _no_submit(monkeypatch)
    _quote(monkeypatch, {"credits": 900, "affordable": False})
    result = media.generate_media("video", {"prompt": "a cat", "model": "kling-video-v3",
                                            "image_url": "https://x/a.png"})
    assert result["error"] == CREDITS_COPY and result["error_type"] == "insufficient_credits"
    assert not no_approval


def test_approval_shows_one_credit_number_then_submits_the_request(signed_in, catalog, no_approval, monkeypatch):
    quoted = _quote(monkeypatch, {"credits": 40, "affordable": True})
    submitted = {}

    def run(media_type, model_id, args, credits, run_id, **_k):
        submitted.update(media_type=media_type, model=model_id, args=args, credits=credits, run_id=run_id)
        return {"id": "job-1", "state": "completed", "credits": 40,
                "outputs": [{"url": "https://cdn.example/a.png"}, {"url": "https://cdn.example/b.png"}]}

    monkeypatch.setattr(media, "run_media", run)
    result = media.generate_media("image", {
        "prompt": "a cat", "model": "flux-2-klein-9b", "aspect_ratio": "landscape",
        "num_outputs": 2, "image_refs": ["https://x/ref.png"]})
    assert result["success"] is True, result
    assert result["image"] == "https://cdn.example/a.png" and len(result["images"]) == 2
    assert result["credits"] == 40 and result["job_id"] == "job-1"
    (tool, reason, rule_key), = no_approval
    assert tool == "image_generate" and rule_key == "image_generate:flux-2-klein-9b"
    assert reason == "Generate an image with Flux Klein — 40 OkVevo credits."
    assert quoted["url"] == "https://portal.example/api/gateway/media/quote"
    sent = {"prompt": "a cat", "aspect_ratio": "landscape", "num_outputs": 2, "image_refs": ["https://x/ref.png"]}
    assert quoted["json"]["model"] == "flux-2-klein-9b" and quoted["json"]["args"] == sent
    assert submitted == {"media_type": "image", "model": "flux-2-klein-9b", "args": sent,
                         "credits": 40, "run_id": quoted["json"]["run_id"]}


def test_run_media_posts_queue_and_waits_on_the_job(signed_in, monkeypatch):
    import httpx

    calls = []
    replies = iter([
        (200, {"request_id": "h1", "job_id": "job-1", "status_url": "https://p/s"}),
        (200, {"id": "job-1", "state": "running", "outputs": []}),
        (200, {"id": "job-1", "state": "completed", "outputs": [{"url": "https://cdn.example/v.mp4"}]}),
    ])

    def request(method, url, headers=None, timeout=None, **kw):
        calls.append((method, url, kw.get("json")))
        status, body = next(replies)
        return httpx.Response(status, json=body, request=httpx.Request(method, url))

    monkeypatch.setattr(httpx, "request", request)
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: False)
    job = media.run_media("video", "kling-video-v3", {"prompt": "p"}, 900, "run-1", sleep=lambda _s: None)
    assert job["outputs"] == [{"url": "https://cdn.example/v.mp4"}]
    assert calls[0] == ("POST", "https://portal.example/api/gateway/media/queue/kling-video-v3",
                        {"prompt": "p", "run_id": "run-1", "approved_credits": 900})
    wait = f"https://portal.example/api/gateway/media/jobs/job-1?wait={media.WAIT_S}"
    assert [c[1] for c in calls[1:]] == [wait, wait]


def test_soul_id_returns_the_character_id(signed_in, monkeypatch):
    import httpx

    replies = iter([(200, {"request_id": "h1", "job_id": "job-1", "response_url": "https://p/r"}),
                    (200, {"id": "job-1", "state": "completed", "outputs": []}),
                    (200, {"id": "char-1", "status": "completed"})])

    def request(method, url, **kw):
        status, body = next(replies)
        return httpx.Response(status, json=body, request=httpx.Request(method, url))

    monkeypatch.setattr(httpx, "request", request)
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: False)
    assert media.run_media("image", "soul-id", {}, 5000, "r", sleep=lambda _s: None)["character_id"] == "char-1"


def test_local_refs_need_rights_then_upload_through_the_portal(signed_in, monkeypatch):
    import httpx

    data_url = "data:video/mp4;base64," + base64.b64encode(b"clip").decode()
    args = {"video_refs": [data_url, "drama-upload://kept"], "image_refs": ["https://x/a.png"]}
    with pytest.raises(media.MediaRunError) as err:
        media.upload_local_files(args, None, False)
    assert err.value.error_type == "rights_confirmation_required"
    assert media.upload_local_files({"image_refs": ["https://x/a.png"]}, None, False) == {
        "image_refs": ["https://x/a.png"]}

    calls = []
    replies = iter([(200, {"path": "uploads/u/1.mp4", "uploadUrl": "https://gcs/put"}),
                    (200, {"ref": "drama-upload://11111111-1111-1111-1111-111111111111"})])

    def request(method, url, **kw):
        calls.append((method, url, kw.get("json")))
        status, body = next(replies)
        return httpx.Response(status, json=body, request=httpx.Request(method, url))

    puts = []
    monkeypatch.setattr(httpx, "request", request)
    monkeypatch.setattr(httpx, "put", lambda url, content=None, headers=None, timeout=None: (
        puts.append((url, content, headers)), httpx.Response(200, request=httpx.Request("PUT", url)))[1])
    out = media.upload_local_files(args, None, True)
    assert out["video_refs"] == ["drama-upload://11111111-1111-1111-1111-111111111111", "drama-upload://kept"]
    assert out["image_refs"] == ["https://x/a.png"]
    assert calls == [("POST", "https://portal.example/api/fal/uploads",
                      {"contentType": "video/mp4", "bytes": 4, "consentRights": True}),
                     ("POST", "https://portal.example/api/fal/uploads/complete", {"path": "uploads/u/1.mp4"})]
    assert puts == [("https://gcs/put", b"clip", {"Content-Type": "video/mp4"})]


def test_run_media_surfaces_portal_errors(signed_in, monkeypatch):
    import httpx

    monkeypatch.setattr(httpx, "request", lambda method, url, **kw: httpx.Response(
        409, json={"error": {"message": "price is higher than the approved estimate; confirm again"}},
        request=httpx.Request(method, url)))
    with pytest.raises(media.MediaRunError, match="confirm again"):
        media.run_media("image", "m", {"prompt": "p"}, 40, "r")


def test_local_refs_go_through_the_guarded_resolver_on_the_local_backend(tmp_path, monkeypatch):
    monkeypatch.setenv("TERMINAL_ENV", "local")
    img = tmp_path / "a.png"
    img.write_bytes(base64.b64decode(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="))
    (tmp_path / ".env").write_text("SECRET=1")
    (tmp_path / "id_rsa").write_text("-----BEGIN OPENSSH PRIVATE KEY-----")
    (tmp_path / "a.mp3").write_bytes(b"ID3" + b"\0" * 32)

    monkeypatch.setattr(media, "_upload_data_url", lambda url: url)
    out = media.upload_local_files(
        {"image_refs": [str(img), "https://x/a.png"], "audio_refs": [str(tmp_path / "a.mp3")]}, None, True)
    assert out["image_refs"][0].startswith("data:image/png;base64,")
    assert out["image_refs"][1] == "https://x/a.png"
    assert out["audio_refs"][0].startswith("data:audio/mpeg;base64,")
    for refs in ({"image_refs": [str(tmp_path / ".env")]}, {"image_refs": [str(tmp_path / "id_rsa")]},
                 {"audio_refs": [str(tmp_path / "id_rsa")]}, {"audio_refs": [str(tmp_path / ".env.mp3")]},
                 {"video_refs": [str(img)]}, {"image_refs": [str(tmp_path / "missing.png")]}):
        with pytest.raises(media.MediaRunError) as err:
            media.upload_local_files(refs, None, True)
        assert err.value.error_type == "unreadable_file"


def _queue(monkeypatch, jobs):
    import httpx

    calls = []
    replies = iter([(200, {"job_id": "job-1"}), *[(200, j) for j in jobs]])

    def request(method, url, headers=None, timeout=None, **kw):
        calls.append((method, url))
        status, body = next(replies)
        return httpx.Response(status, json=body, request=httpx.Request(method, url))

    monkeypatch.setattr(httpx, "request", request)
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: False)
    return calls


RUNNING = {"id": "job-1", "state": "running", "outputs": []}


def test_run_media_time_limit_leaves_the_job_running(signed_in, monkeypatch):
    calls = _queue(monkeypatch, [RUNNING, RUNNING])
    clock = iter([0, 10, 10_000])
    job = media.run_media("image", "m", {"prompt": "p"}, 40, "r", now=lambda: next(clock), sleep=lambda _s: None)
    assert job == {"id": "job-1", "state": "pending"}
    assert all(not url.endswith("/cancel") for _m, url in calls)


def test_run_media_interrupt_asks_the_portal_and_failed_job_fails_fast(signed_in, monkeypatch):
    calls = _queue(monkeypatch, [{"ok": True, "state": "done"}])
    monkeypatch.setattr("tools.interrupt.is_interrupted", lambda: bool(calls))
    with pytest.raises(media.MediaRunError, match="Stopped") as stopped:
        media.run_media("image", "m", {"prompt": "p"}, 40, "r", sleep=lambda _s: None)
    assert calls[-1] == ("POST", "https://portal.example/api/gateway/media/jobs/job-1/cancel")
    assert stopped.value.job_id == "job-1"

    _queue(monkeypatch, [{"id": "job-1", "state": "failed", "error": {"code": "vendor_failed", "message": "It failed."}}])
    with pytest.raises(media.MediaRunError) as err:
        media.run_media("image", "m", {"prompt": "p"}, 40, "r", sleep=lambda _s: None)
    assert err.value.error_type == "vendor_failed"


def test_picker_rows_put_ask_first(catalog):
    rows = media.picker_rows("video")
    assert rows == [{"id": "ask", "display": "Ask me each time"}, {"id": "kling-video-v3", "display": "Kling"}]
    assert media._build_image_provider().default_model() == "ask"


def test_media_models_tool(catalog):
    listed = json.loads(media.handle_media_models({"type": "image", "mode": "text_to_image"}))
    assert [m["id"] for m in listed["models"]] == ["flux-2-klein-9b", "seedream-v4"]
    found = json.loads(media.handle_media_models({"action": "search", "query": "edit"}))
    assert [m["id"] for m in found["models"]] == ["nano-banana-pro-edit"]
    missing = json.loads(media.handle_media_models({"action": "get", "model": "kling-v3"}))
    assert missing["error_type"] == "unknown_model" and "kling-video-v3" in missing["closest"]


def test_approval_says_up_to_when_hold_is_a_ceiling(signed_in, catalog, no_approval, monkeypatch):
    _quote(monkeypatch, {"credits": 159, "affordable": True, "upTo": True})
    monkeypatch.setattr(media, "run_media", lambda *_a, **_k: {
        "id": "job-1", "state": "completed", "outputs": [{"url": "https://cdn.example/a.png"}]})
    assert media.generate_media("image", {"prompt": "a cat", "model": "flux-2-klein-9b"})["success"] is True
    (_tool, reason, _key), = no_approval
    assert reason == "Generate an image with Flux Klein — up to 159 OkVevo credits."


def test_edit_filter_includes_image_edit_models(catalog, monkeypatch):
    rows = MODELS + [{"id": "seedream-v5-edit", "display_name": "Seedream Edit", "description": "",
                      "type": "image", "modes": ["image_edit"], "credits": 70, "sale": None}]
    monkeypatch.setattr(catalog, "fetch_media_models", lambda **_k: rows)
    listed = json.loads(media.handle_media_models({"type": "image", "mode": "edit"}))
    assert [m["id"] for m in listed["models"]] == ["nano-banana-pro-edit", "seedream-v5-edit"]
