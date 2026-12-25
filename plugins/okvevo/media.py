"""OkVevo image + video generation — canonical catalog models through the OkVevo portal.

The agent names a catalog model (see ``media_models``) or the user's own
default. The request goes to OkVevo as written: the portal checks and converts
settings, picks the vendor route, holds credits once and fails over between
routes. This side uploads local files, quotes, asks for approval with one
credit number, submits to ``{gateway}/media/queue/<model>`` and then waits on
the portal's job (``{gateway}/media/jobs/<id>``). It never cancels by itself;
Stop asks the portal to cancel.

``image_generate`` / ``video_generate`` are registered over upstream's tools
(``register_tool(override=True)``, see docs/okvevo/FORK-INVENTORY.md). The thin
providers keep "OkVevo" selectable as the image/video backend and feed the
model picker; they hold no model list of their own.
"""

from __future__ import annotations

import base64
import json
import logging
import mimetypes
import os
import re
import time
import uuid
from typing import Any, Optional

from agent.image_gen_provider import ImageGenProvider
from agent.image_gen_provider import error_response as img_error
from agent.image_gen_provider import success_response as img_success
from agent.video_gen_provider import VideoGenProvider
from agent.video_gen_provider import error_response as vid_error
from agent.video_gen_provider import success_response as vid_success

from plugins.okvevo import gateway, media_sync
from plugins.okvevo import media_catalog as catalog
from plugins.okvevo.errors import map_public_error
from plugins.okvevo.gateway import okvevo_fal_available, okvevo_is_internal_channel, okvevo_portal_headers

logger = logging.getLogger(__name__)

SIGN_IN_MSG = "Sign in to OkVevo to generate images and videos — they're included with your plan."
TOOL_FOR = {"image": "image_generate", "video": "video_generate"}
_TIMEOUT_S = {"image": 15 * 60, "video": 45 * 60}
WAIT_S = 10  # the portal holds each check this long; Stop is noticed between checks
_HTTP_TIMEOUT_S = 150.0  # above the portal's 120 s file copy
_RETRY_S = 5.0
_SUBMIT_TRIES = 4
_MAX_INLINE_BYTES = 20 * 1024 * 1024
SOUL_ID = "soul-id"
_CLIENT_ONLY = ("model", "rights_confirmed", "run_id")
_FILE_KEYS = {"image_refs": "image", "video_refs": "video", "audio_refs": "audio",
              "start_image": "image", "end_image": "image", "mask_image": "image"}
STOP_ANSWERS = {
    "done": "Stopped. The held credits are back, unless it had already finished.",
    "running": "Stop sent. If the model already started, it may still finish and be charged once; "
               "otherwise the credits come back.",
}


class MediaRunError(Exception):
    def __init__(self, message: str, error_type: str = "api_error", job_id: str | None = None):
        super().__init__(message)
        self.error_type = error_type
        self.job_id = job_id


# --- schema (C2) ----------------------------------------------------------------------------------

def tool_schema(media_type: str) -> dict[str, Any]:
    refs = {"type": "array", "items": {"type": "string"}}
    props: dict[str, Any] = {
        "model": {"type": "string", "description": (
            "Catalog model id from media_models. Omit only when the user set a default; "
            "with no default the call returns model_choice_required and spends nothing.")},
        "prompt": {"type": "string", "description": "What to create, or the edit to apply. Be detailed."},
        "negative_prompt": {"type": "string", "description": "What to avoid."},
        "aspect_ratio": {"type": "string", "description": "For example 16:9, 9:16, 1:1, 4:3."},
        "resolution": {"type": "string", "description": "For example 720p, 1080p, 1K, 2K."},
        "num_outputs": {"type": "integer", "minimum": 1, "description": "How many to generate."},
        "seed": {"type": "integer", "description": "Seed for a reproducible result."},
        "output_format": {"type": "string", "description": "For example png, jpeg, webp."},
        "image_refs": {**refs, "description": (
            "Source or reference images: public URLs or absolute local file paths.")},
        "extra": {"type": "object", "description": (
            "Model-specific inputs by their field name, only when media_models get lists them. "
            "Local file paths in here are uploaded too.")},
        "rights_confirmed": {"type": "boolean", "description": (
            "Set true only after the user confirmed they have the right to use the local files "
            "(faces, voices, footage). Local files are uploaded to OkVevo.")},
        "run_id": {"type": "string", "description": (
            "Only when retrying a network_error: the run_id it returned, so the job isn't made twice.")},
    }
    if media_type == "video":
        props["duration"] = {"type": "integer", "minimum": 1, "description": "Length in seconds."}
        props["generate_audio"] = {"type": "boolean", "description": "Generate sound with the video."}
        props["video_refs"] = {**refs, "description": "Source or reference videos (URLs or local paths)."}
        props["audio_refs"] = {**refs, "description": "Audio to drive the video (URLs or local paths)."}
        props["start_image"] = {"type": "string", "description": "First frame (URL or local path)."}
        props["end_image"] = {"type": "string", "description": "Last frame (URL or local path)."}
        description = (
            "Generate a video from text, images, video or audio with an OkVevo catalog model. "
            "Waits until the video is ready (can take minutes). Returns the URL in `video`; if it "
            "is still being made, returns status pending with a job_id for media_job.")
    else:
        props["mask_image"] = {"type": "string", "description": "Edit mask (URL or local path)."}
        description = (
            "Generate or edit images with an OkVevo catalog model. Pass image_refs to edit or "
            "guide with reference images. Returns the URL in `image` (all outputs in `images`).")
    description += (" The user approves the credit cost before anything runs. "
                    "Call media_models to see models and their credits. A setting the model "
                    "can't take returns invalid_setting with the allowed values.")
    return {"name": TOOL_FOR[media_type], "description": description,
            "parameters": {"type": "object", "properties": props, "required": ["prompt"]}}


def request_args(args: dict[str, Any]) -> dict[str, Any]:
    """The request as the agent wrote it, minus keys only this app reads. The portal checks,
    converts and answers invalid_setting; nothing is translated here."""
    return {k: v for k, v in args.items() if k not in _CLIENT_ONLY and v is not None and v != ""}


# --- model resolution -----------------------------------------------------------------------------

def resolve_model(media_type: str, explicit: Any, mode: str) -> tuple[Optional[dict], Optional[dict]]:
    """``(model_row, None)`` or ``(None, error_payload)``. Explicit → user default → ask."""
    wanted = explicit.strip() if isinstance(explicit, str) else ""
    if wanted and wanted != catalog.ASK_EACH_TIME:
        found = catalog.lookup(wanted, media_type)
        if found:
            return found, None
        return None, {"error_type": "unknown_model",
                      "error": f"'{wanted}' is not an OkVevo {media_type} model.",
                      "closest": catalog.closest_models(wanted, media_type),
                      "hint": "Use one of the closest ids, or call media_models to search."}
    default = catalog.configured_default(media_type)
    if default:
        return default, None
    options = [catalog.public_row(m) for m in catalog.models_of(media_type, mode=mode)[:4]]
    return None, {"error_type": "model_choice_required",
                  "error": f"Which {media_type} model should I use? Nothing was generated or charged.",
                  "options": options,
                  "hint": "Ask the user to pick one (or let you pick), then call again with model set."}


# --- local refs -----------------------------------------------------------------------------------

def _audio_data_url(ref: str, task_id: Optional[str]) -> str:
    """Upstream's resolver only knows images/video; audio gets the same guard + bounded read."""
    from pathlib import Path

    from tools.image_source import (NotAnImage, ResolveContext, SourceNotFound, _guard_credential_read,
                                    _permitted_host_read_target, _read_host_bytes_bounded)

    path = Path(os.path.expanduser(ref[len("file://"):] if ref.lower().startswith("file://") else ref))
    mime = mimetypes.guess_type(path.name)[0] or ""
    if not mime.startswith("audio/"):
        raise NotAnImage("source is not a recognized audio file", src=ref)
    target = _permitted_host_read_target(path, ResolveContext(task_id=task_id))
    if target is None or not target.is_file():
        raise SourceNotFound(f"media file not found: '{path}'", src=ref)
    _guard_credential_read(target, ref)
    data = _read_host_bytes_bounded(target, ref, _MAX_INLINE_BYTES)
    return f"data:{mime};base64,{base64.b64encode(data).decode()}"


def _inline_ref(ref: str, kind: str, task_id: Optional[str]) -> str:
    """Path → data: URL (the portal can't read this disk) through upstream's credential guard,
    type sniff and bounded read on every backend. URLs pass through."""
    from model_tools import _run_async
    from tools.image_source import ImageResolutionError, resolve_local_source_to_data_url

    if not isinstance(ref, str) or ref.strip().lower().startswith(("http://", "https://", "data:")):
        return ref
    try:
        if kind == "audio":
            url = _audio_data_url(ref.strip(), task_id)
        else:
            url = _run_async(resolve_local_source_to_data_url(ref, task_id, permitted=(kind,)))
    except ImageResolutionError as exc:
        raise MediaRunError(f"Couldn't use {ref}: {exc}", "unreadable_file") from exc
    if len(url) * 3 // 4 > _MAX_INLINE_BYTES:
        raise MediaRunError(f"{os.path.basename(ref)} is over 20 MB — use a smaller file or a URL.",
                            "unreadable_file")
    return url


def _local_file(value: Any, strict: bool) -> Optional[str]:
    """A local path or data: URL that must be uploaded, else None. In file settings (strict)
    anything that isn't a link is a path; inside ``extra`` only an existing absolute path is."""
    if not isinstance(value, str) or not value.strip():
        return None
    ref = value.strip()
    if ref.lower().startswith(("http://", "https://", "drama-upload://")):
        return None
    if strict or ref.lower().startswith("data:"):
        return ref
    path = os.path.expanduser(ref[len("file://"):] if ref.lower().startswith("file://") else ref)
    return ref if os.path.isabs(path) and os.path.isfile(path) else None


def _kind_of(path: str) -> str:
    kind = (mimetypes.guess_type(path)[0] or "").split("/")[0]
    if kind not in ("image", "video", "audio"):
        raise MediaRunError(f"Couldn't use {path}: not an image, video or audio file.", "unreadable_file")
    return kind


def upload_local_files(args: dict[str, Any], task_id: Optional[str], rights_confirmed: bool) -> dict[str, Any]:
    """Every local file in a file setting or anywhere in ``extra`` → an OkVevo upload ref.
    Returns a new dict; ``args`` is not changed."""
    found: list[str] = []

    def walk(node: Any, kind: Optional[str]) -> Any:
        if isinstance(node, dict):
            return {k: walk(v, kind) for k, v in node.items()}
        if isinstance(node, list):
            return [walk(v, kind) for v in node]
        ref = _local_file(node, strict=kind is not None)
        if ref is None:
            return node
        found.append(ref)
        if not rights_confirmed:
            return node
        return _upload_data_url(_inline_ref(ref, kind or ("" if ref.startswith("data:") else _kind_of(ref)), task_id))

    out = {k: walk(v, _FILE_KEYS.get(k)) if k in _FILE_KEYS or k == "extra" else v for k, v in args.items()}
    if found and not rights_confirmed:
        raise MediaRunError(
            "Ask the user to confirm they have the right to use these files (faces, voices, footage), "
            "then call again with rights_confirmed=true.", "rights_confirmation_required")
    return out


def _upload_error(res) -> str:
    try:
        error = res.json().get("error")
    except Exception:
        error = None
    return error if isinstance(error, str) else f"HTTP {res.status_code}"


def _upload_data_url(data_url: str) -> str:
    """data: URL → portal upload (measured server-side) → ``drama-upload://<id>``.
    Higgsfield needs https links and clip-priced models take only measured uploads."""
    import httpx

    header, b64 = data_url.split(",", 1)
    mime = header[len("data:"):].split(";")[0]
    data = base64.b64decode(b64)
    origin = gateway.okvevo_web_origin()
    res = _request("POST", f"{origin}/api/fal/uploads",
                   json={"contentType": mime, "bytes": len(data), "consentRights": True})
    if res.status_code != 200:
        raise MediaRunError(f"Couldn't upload the file: {_upload_error(res)}", "upload_failed")
    slot = res.json()
    put = httpx.put(slot["uploadUrl"], content=data, headers={"Content-Type": mime}, timeout=300.0)
    if put.status_code >= 300:
        raise MediaRunError(f"Couldn't upload the file (HTTP {put.status_code}).", "upload_failed")
    done = _request("POST", f"{origin}/api/fal/uploads/complete", json={"path": slot["path"]})
    if done.status_code != 200:
        raise MediaRunError(f"Couldn't use the file: {_upload_error(done)}", "unreadable_file")
    return str(done.json()["ref"])


# --- portal queue ---------------------------------------------------------------------------------

# Media codes whose message the portal writes for users (never vendor text); older codes keep our wording.
_PORTAL_WORDED = frozenset({
    "invalid_setting", "unsupported_file", "content_rejected", "generation_failed", "model_unavailable",
    "busy", "model_not_found", "insufficient_credits", "credits_held", "refund_pending", "plan_inactive",
    "internal_error",
})


def _portal_error(res) -> MediaRunError:
    try:
        error = res.json().get("error")
    except Exception:
        error = None
    error = error if isinstance(error, dict) else {}
    code = error.get("code") if isinstance(error.get("code"), str) else None
    raw = error.get("message") if isinstance(error.get("message"), str) else f"HTTP {res.status_code}"
    if code not in _PORTAL_WORDED and not okvevo_is_internal_channel():
        raw = map_public_error(raw, status=res.status_code, error_type=code) or raw
    return MediaRunError(raw, code or "api_error")


def _request(method: str, url: str, *, timeout: float = 60.0, **kw):
    import httpx

    token = gateway.ensure_okvevo_id_token()
    if not token:
        raise MediaRunError(SIGN_IN_MSG, "auth_required")
    res = httpx.request(method, url, headers=okvevo_portal_headers(token), timeout=timeout, **kw)
    if res.status_code in (401, 403):
        refreshed = gateway.ensure_okvevo_id_token(force=True)
        if refreshed and refreshed != token:
            res = httpx.request(method, url, headers=okvevo_portal_headers(refreshed), timeout=timeout, **kw)
    return res


def stop_job(job_id: str) -> str:
    """Ask the portal to cancel; its answer is what the user sees."""
    try:
        res = _request("POST", f"{gateway.okvevo_gateway_base_url()}/media/jobs/{job_id}/cancel")
    except Exception as exc:
        logger.warning("okvevo media cancel failed: %s", exc)
        return "Couldn't reach OkVevo to stop it. It will finish or be returned on its own; check media_job later."
    if res.status_code != 200:
        return str(_portal_error(res))
    body = res.json()
    return str(body.get("message") or STOP_ANSWERS.get(str(body.get("state")), STOP_ANSWERS["running"]))


def wait_job(media_type: str, job_id: str, *, now=time.monotonic, sleep=time.sleep) -> dict[str, Any]:
    """Follow the portal's job until it finishes. Network trouble and 5xx keep waiting; the
    time limit returns ``{"state": "pending"}`` and leaves the job running (never cancels)."""
    import httpx
    from tools.interrupt import is_interrupted

    url = f"{gateway.okvevo_gateway_base_url()}/media/jobs/{job_id}?wait={WAIT_S}"
    deadline = now() + _TIMEOUT_S[media_type]
    while True:
        if is_interrupted():
            raise MediaRunError(stop_job(job_id), "interrupted")
        if now() > deadline:
            return {"id": job_id, "state": "pending"}
        try:
            res = _request("GET", url, timeout=_HTTP_TIMEOUT_S)
        except httpx.TransportError as exc:
            logger.info("okvevo media wait %s: %s", job_id, exc)
            sleep(_RETRY_S)
            continue
        if res.status_code >= 500:
            sleep(_RETRY_S)
            continue
        if res.status_code != 200:
            raise _portal_error(res)
        job = res.json()
        if job.get("state") == "completed":
            return job
        if job.get("state") == "failed":
            error = job.get("error") if isinstance(job.get("error"), dict) else {}
            raise MediaRunError(str(error.get("message") or "The generation failed. No credits were used."),
                                str(error.get("code") or "api_error"))
        sleep(float(job.get("poll_after_s") or 0))


def _client_ref() -> Optional[dict[str, str]]:
    """The local chat to post the file into if the app is closed before it finishes."""
    from gateway.session_context import get_session_env

    chat = get_session_env("HERMES_SESSION_CHAT_ID") if get_session_env("HERMES_SESSION_PLATFORM") == "local" else ""
    return {"chat_id": chat} if chat else None


def run_media(media_type: str, model_id: str, args: dict[str, Any], approved_credits: int,
              run_id: str, *, now=time.monotonic, sleep=time.sleep) -> dict[str, Any]:
    from tools.interrupt import is_interrupted

    if is_interrupted():
        raise MediaRunError("Stopped before it started. No credits were used.", "interrupted")
    import httpx

    base = gateway.okvevo_gateway_base_url()
    body = {**args, "run_id": run_id, "approved_credits": approved_credits}
    if ref := _client_ref():
        body["client_ref"] = ref
    # A lost reply may hide a hold: resend the same body, which the portal answers with the same job.
    for attempt in range(_SUBMIT_TRIES):
        try:
            res = _request("POST", f"{base}/media/queue/{model_id}", timeout=_HTTP_TIMEOUT_S, json=body)
            break
        except httpx.TransportError as exc:
            logger.info("okvevo media submit %s: %s", run_id, exc)
            if attempt == _SUBMIT_TRIES - 1:
                raise MediaRunError(f"Couldn't reach OkVevo to start it. Try again with run_id {run_id}; "
                                    "it is charged only once.", "network_error") from exc
            sleep(_RETRY_S)
    # The portal can't confirm an earlier send of this run_id (202), or its files were uploaded again (409).
    if res.status_code == 202 or (res.status_code == 409 and "idempotency" in res.text):
        raise MediaRunError("It may already be running. Check media_job list before trying again; "
                            "it is charged only once.", "submit_unknown")
    if res.status_code != 200:
        raise _portal_error(res)
    handle = res.json()
    job_id = str(handle.get("job_id") or "")
    if not job_id:
        raise MediaRunError("The OkVevo gateway didn't return a job to follow.")
    try:
        job = wait_job(media_type, job_id, now=now, sleep=sleep)
        if model_id == SOUL_ID and job.get("state") == "completed" and handle.get("response_url"):
            # Soul ID trains a character: the result is its id (later used as extra.custom_reference_id).
            done = _request("GET", handle["response_url"])
            if done.status_code != 200:
                raise _portal_error(done)
            job["character_id"] = str(done.json().get("id") or "")
    except MediaRunError as exc:
        exc.job_id = job_id
        raise
    except Exception as exc:
        logger.warning("okvevo media wait failed (%s): %s", job_id, exc, exc_info=True)
        raise MediaRunError(f"Lost track of it. Check later with media_job status {job_id}; "
                            "it is charged only once.", "api_error", job_id) from exc
    return job


# --- entry point ----------------------------------------------------------------------------------

def generate_media(media_type: str, args: dict[str, Any], task_id: Optional[str] = None, *,
                   now=time.monotonic, sleep=time.sleep) -> dict[str, Any]:
    req = request_args(args)
    prompt = str(req.get("prompt") or "")

    def fail(error: str, error_type: str, model: str = "", **extra: Any) -> dict[str, Any]:
        if media_type == "image":
            body = img_error(error=error, error_type=error_type, provider="okvevo", model=model,
                             prompt=prompt, aspect_ratio=str(req.get("aspect_ratio", "")))
        else:
            body = vid_error(error=error, error_type=error_type, provider="okvevo", model=model,
                             prompt=prompt, aspect_ratio=str(req.get("aspect_ratio", "")))
        body.update(extra)
        return body

    if not okvevo_fal_available():
        return fail(SIGN_IN_MSG, "auth_required")
    if not prompt.strip():
        return fail("prompt is required.", "missing_prompt")
    try:
        row, problem = resolve_model(media_type, args.get("model"), catalog.call_mode(media_type, req))
    except catalog.MediaCatalogUnavailable as exc:
        return fail(str(exc), "catalog_unavailable")
    if problem:
        error, error_type = problem.pop("error"), problem.pop("error_type")
        return fail(error, error_type, **problem)
    model_id = str(row["id"])
    try:
        req = upload_local_files(req, task_id, args.get("rights_confirmed") is True)
    except MediaRunError as exc:
        return fail(str(exc), exc.error_type, model_id)
    run_id = str(args.get("run_id") or "").strip() or str(uuid.uuid4())
    credits, denial, denial_type, said = gateway.okvevo_media_spend_gate(
        TOOL_FOR[media_type], model_id, str(row.get("display_name") or model_id), req, run_id)
    if denial:
        return fail(denial, denial_type, model_id, **said)
    try:
        job = run_media(media_type, model_id, req, credits, run_id, now=now, sleep=sleep)
    except MediaRunError as exc:
        return fail(str(exc), exc.error_type, model_id, run_id=run_id,
                    **({"job_id": exc.job_id} if exc.job_id else {}))
    except Exception as exc:
        logger.warning("okvevo media run failed (%s): %s", model_id, exc, exc_info=True)
        return fail(map_public_error(str(exc)) or "Something went wrong on my end — give that another try.",
                    "api_error", model_id)
    if job["state"] == "pending":
        return fail(f"Still being made. Check later with media_job status {job['id']}; "
                    "it is charged only once.", "pending", model_id, status="pending", job_id=job["id"], **said)
    urls = [str(o["url"]) for o in job.get("outputs") or [] if isinstance(o, dict) and o.get("url")]
    if not urls and not job.get("character_id"):
        return fail("The model finished but returned no file.", "empty_response", model_id)
    extra = {"credits": job.get("credits", credits), "run_id": run_id, "job_id": job.get("id"), **said}
    try:
        # Portal links expire; the chat shows the saved copy, and the sync won't post it again.
        files, _first = media_sync.keep(job)
    except Exception as exc:
        logger.info("okvevo media %s not saved here (%s); the sync will deliver it", job.get("id"), exc)
        files = []
    if files:
        extra["urls"], urls = urls, files
    modality = "image" if req.get("image_refs") or req.get("start_image") else "text"
    if job.get("character_id"):
        extra["character_id"] = job["character_id"]
    if media_type == "image":
        return img_success(image=urls[0] if urls else "", model=model_id, prompt=prompt,
                           aspect_ratio=str(req.get("aspect_ratio", "")), provider="okvevo",
                           modality=modality, extra={**extra, "images": urls})
    return vid_success(video=urls[0], model=model_id, prompt=prompt, modality=modality,
                       aspect_ratio=str(req.get("aspect_ratio", "")), provider="okvevo", extra=extra,
                       duration=int(m[0]) if (m := re.match(r"\d+", str(req.get("duration") or ""))) else 0)


# --- tools (C1 / C3) ------------------------------------------------------------------------------

def _upstream_image_handler():
    from tools.image_generation_tool import _handle_image_generate

    return _handle_image_generate


def _upstream_video_handler():
    from tools.video_generation_tool import _handle_video_generate

    return _handle_video_generate


def _tool_handler(media_type: str):
    upstream = _upstream_image_handler if media_type == "image" else _upstream_video_handler

    def handler(args: dict[str, Any], **kw: Any) -> str:
        # Internal team builds with their own vendor key keep upstream's direct path.
        if not okvevo_fal_available() and okvevo_is_internal_channel():
            return upstream()(args, **kw)
        result = json.dumps(generate_media(media_type, args or {}, kw.get("task_id")))
        if media_type == "image":
            from tools.image_generation_tool import _postprocess_image_generate_result

            return _postprocess_image_generate_result(result, task_id=kw.get("task_id"))
        return result

    return handler


def _tool_check(media_type: str):
    def check() -> bool:
        if okvevo_fal_available():
            return True
        if not okvevo_is_internal_channel():
            return False
        if media_type == "image":
            from tools.image_generation_tool import check_image_generation_requirements as upstream_check
        else:
            from tools.video_generation_tool import check_video_generation_requirements as upstream_check
        return upstream_check()

    return check


MEDIA_MODELS_SCHEMA = {
    "name": "media_models",
    "description": (
        "List, search or get OkVevo image and video models with their credits. Use before "
        "image_generate / video_generate when the user hasn't picked a model."),
    "parameters": {"type": "object", "properties": {
        "action": {"type": "string", "enum": ["list", "search", "get"], "default": "list"},
        "type": {"type": "string", "enum": ["image", "video"]},
        "mode": {"type": "string", "enum": [
            "text_to_image", "edit", "text_to_video", "image_to_video", "video_to_video", "audio_to_video"]},
        "query": {"type": "string", "description": "Words to search for (action=search)."},
        "model": {"type": "string", "description": "Model id (action=get)."},
        "refresh": {"type": "boolean", "description": "Fetch the latest list from OkVevo now."},
    }},
}


def handle_media_models(args: dict[str, Any], **_kw: Any) -> str:
    action = str(args.get("action") or "list")
    try:
        if action == "get":
            wanted = str(args.get("model") or "")
            row = catalog.find_model(wanted, args.get("type"))
            if row is None:
                return json.dumps({"success": False, "error_type": "unknown_model",
                                   "error": f"'{wanted}' is not an OkVevo model.",
                                   "closest": catalog.closest_models(wanted, args.get("type"))})
            return json.dumps({"success": True, "model": row})
        rows = catalog.models_of(args.get("type"), mode=args.get("mode"),
                                 query=args.get("query") if action == "search" else None,
                                 force=bool(args.get("refresh")))
        return json.dumps({"success": True, "count": len(rows),
                           "models": [catalog.public_row(m) for m in rows[:40]]})
    except catalog.MediaCatalogUnavailable as exc:
        return json.dumps({"success": False, "error_type": "catalog_unavailable", "error": str(exc)})


MEDIA_JOB_SCHEMA = {
    "name": "media_job",
    "description": (
        "Check, list or download OkVevo image and video jobs. Never starts or pays for a generation. "
        "Use status with the job_id of a pending result; download saves a finished job's files."),
    "parameters": {"type": "object", "properties": {
        "action": {"type": "string", "enum": ["status", "list", "download"], "default": "status"},
        "job_id": {"type": "string", "description": "Job id (status, download)."},
        "after": {"type": "string", "description": "Cursor from a previous list's `next`."},
    }},
}


def _get_job(job_id: str) -> dict[str, Any]:
    res = _request("GET", f"{gateway.okvevo_gateway_base_url()}/media/jobs/{job_id}")
    if res.status_code != 200:
        raise _portal_error(res)
    return res.json()


def handle_media_job(args: dict[str, Any], **_kw: Any) -> str:
    action = str(args.get("action") or "status")
    job_id = str(args.get("job_id") or "").strip()
    try:
        if action == "list":
            res = _request("GET", f"{gateway.okvevo_gateway_base_url()}/media/jobs",
                           params={"after": args["after"]} if args.get("after") else None)
            if res.status_code != 200:
                raise _portal_error(res)
            return json.dumps({"success": True, **res.json()})
        if not job_id:
            return json.dumps({"success": False, "error_type": "missing_job_id", "error": "job_id is required."})
        job = _get_job(job_id)
        if action != "download":
            return json.dumps({"success": True, "job": job})
        if job.get("state") != "completed":
            return json.dumps({"success": False, "error_type": "not_ready", "job": job,
                               "error": "This job has no finished file to download."})
        return json.dumps({"success": True, "job": job, "files": media_sync.keep(job)[0]})
    except MediaRunError as exc:
        return json.dumps({"success": False, "error_type": exc.error_type, "error": str(exc)})
    except (OSError, ValueError) as exc:
        return json.dumps({"success": False, "error_type": "download_failed", "error": f"Couldn't save the file: {exc}"})


def register_tools(ctx) -> None:
    for media_type, toolset, emoji in (("image", "image_gen", "🎨"), ("video", "video_gen", "🎬")):
        ctx.register_tool(TOOL_FOR[media_type], toolset, tool_schema(media_type), _tool_handler(media_type),
                          check_fn=_tool_check(media_type), emoji=emoji, override=True)
    ctx.register_tool("media_models", "image_gen", MEDIA_MODELS_SCHEMA, handle_media_models,
                      check_fn=okvevo_fal_available, emoji="🗂️")
    ctx.register_tool("media_job", "image_gen", MEDIA_JOB_SCHEMA, handle_media_job,
                      check_fn=okvevo_fal_available, emoji="📥")


# --- providers (backend selection + picker rows) --------------------------------------------------

def picker_rows(media_type: str) -> list[dict[str, Any]]:
    rows = [{"id": catalog.ASK_EACH_TIME, "display": "Ask me each time"}]
    try:
        rows += [{"id": m["id"], "display": m.get("display_name") or m["id"]}
                 for m in catalog.models_of(media_type)]
    except catalog.MediaCatalogUnavailable:
        pass
    return rows


class OkvevoImageGenProvider(ImageGenProvider):
    @property
    def name(self) -> str:
        return "okvevo"

    @property
    def display_name(self) -> str:
        return "OkVevo"

    def is_available(self) -> bool:
        return okvevo_fal_available()

    def get_setup_schema(self) -> dict[str, Any]:
        return {"name": "OkVevo", "badge": "included",
                "tag": "Image generation included with your OkVevo plan.", "env_vars": []}

    def list_models(self) -> list[dict[str, Any]]:
        return picker_rows("image")

    def default_model(self) -> Optional[str]:
        return catalog.ASK_EACH_TIME

    def capabilities(self) -> dict[str, Any]:
        return {"modalities": ["text", "image"], "max_reference_images": 8}

    def generate(self, prompt: str, aspect_ratio: str = "", **kwargs: Any) -> dict[str, Any]:
        return generate_media("image", {**kwargs, "prompt": prompt, "aspect_ratio": aspect_ratio})


class OkvevoVideoGenProvider(VideoGenProvider):
    @property
    def name(self) -> str:
        return "okvevo"

    @property
    def display_name(self) -> str:
        return "OkVevo"

    def is_available(self) -> bool:
        return okvevo_fal_available()

    def get_setup_schema(self) -> dict[str, Any]:
        return {"name": "OkVevo", "badge": "included",
                "tag": "Video generation included with your OkVevo plan.", "env_vars": []}

    def list_models(self) -> list[dict[str, Any]]:
        return picker_rows("video")

    def default_model(self) -> Optional[str]:
        return catalog.ASK_EACH_TIME

    def generate(self, prompt: str, **kwargs: Any) -> dict[str, Any]:
        return generate_media("video", {**kwargs, "prompt": prompt})


def _build_image_provider():
    return OkvevoImageGenProvider()


def _build_video_provider():
    return OkvevoVideoGenProvider()
