"""OkVevo image + video generation — canonical catalog models through the OkVevo portal.

The agent names a catalog model (see ``media_models``) or the user's own
default. The portal picks the vendor route, holds credits once and fails over
between routes; this side quotes, asks for approval with one credit number,
submits to ``{gateway}/media/queue/<model>`` and polls until done.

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
import time
import uuid
from typing import Any, Optional

from agent.image_gen_provider import ImageGenProvider
from agent.image_gen_provider import error_response as img_error
from agent.image_gen_provider import success_response as img_success
from agent.video_gen_provider import VideoGenProvider
from agent.video_gen_provider import error_response as vid_error
from agent.video_gen_provider import success_response as vid_success

from plugins.okvevo import gateway
from plugins.okvevo import media_catalog as catalog
from plugins.okvevo.errors import map_public_error
from plugins.okvevo.gateway import okvevo_fal_available, okvevo_is_internal_channel, okvevo_portal_headers

logger = logging.getLogger(__name__)

SIGN_IN_MSG = "Sign in to OkVevo to generate images and videos — they're included with your plan."
TOOL_FOR = {"image": "image_generate", "video": "video_generate"}
_TIMEOUT_S = {"image": 15 * 60, "video": 45 * 60}
_POLL_S = 3.0
_MAX_INLINE_BYTES = 20 * 1024 * 1024
_ASPECT_WORDS = {"landscape": "16:9", "portrait": "9:16", "square": "1:1"}
SOUL_ID = "soul-id"


class MediaRunError(Exception):
    def __init__(self, message: str, error_type: str = "api_error"):
        super().__init__(message)
        self.error_type = error_type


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
            "Model-specific inputs by their field name, only when media_models get lists them.")},
        "rights_confirmed": {"type": "boolean", "description": (
            "Set true only after the user confirmed they have the right to use the local files "
            "(faces, voices, footage). Local files are uploaded to OkVevo.")},
    }
    if media_type == "video":
        props["duration"] = {"type": "integer", "minimum": 1, "description": "Length in seconds."}
        props["generate_audio"] = {"type": "boolean", "description": "Generate sound with the video."}
        props["video_refs"] = {**refs, "description": "Source or reference videos (URLs or local paths)."}
        props["audio_refs"] = {**refs, "description": "Audio to drive the video (URLs or local paths)."}
        description = (
            "Generate a video from text, images, video or audio with an OkVevo catalog model. "
            "Blocks until the video is ready (can take minutes). Returns the URL in `video`.")
    else:
        description = (
            "Generate or edit images with an OkVevo catalog model. Pass image_refs to edit or "
            "guide with reference images. Returns the URL in `image` (all outputs in `images`).")
    description += (" The user approves the credit cost before anything runs. "
                    "Call media_models to see models and their credits.")
    return {"name": TOOL_FOR[media_type], "description": description,
            "parameters": {"type": "object", "properties": props, "required": ["prompt"]}}


def _ref_list(*values: Any) -> list[str]:
    out: list[str] = []
    for value in values:
        items = [value] if isinstance(value, str) else value if isinstance(value, (list, tuple)) else []
        out.extend(item.strip() for item in items if isinstance(item, str) and item.strip())
    return out


def _int(value: Any) -> Optional[int]:
    try:
        return None if value is None or value == "" or isinstance(value, bool) else int(value)
    except (TypeError, ValueError):
        return None


def canonical_args(media_type: str, args: dict[str, Any]) -> dict[str, Any]:
    """Tool args → B4 canonical params. Accepts upstream's image_url / reference_image_urls /
    audio names so replayed or habit-formed calls still work; unknown keys are dropped."""
    out: dict[str, Any] = {"prompt": str(args.get("prompt") or "").strip()}
    for key in ("negative_prompt", "resolution", "output_format"):
        if isinstance(args.get(key), str) and args[key].strip():
            out[key] = args[key].strip()
    aspect = args.get("aspect_ratio")
    if isinstance(aspect, str) and aspect.strip():
        out["aspect_ratio"] = _ASPECT_WORDS.get(aspect.strip().lower(), aspect.strip())
    for key in ("num_outputs", "seed") + (("duration",) if media_type == "video" else ()):
        if (n := _int(args.get(key))) is not None:
            out[key] = n
    if media_type == "image" and "num_outputs" not in out and (n := _int(args.get("num_images"))):
        out["num_outputs"] = n
    audio = args.get("generate_audio", args.get("audio"))
    if media_type == "video" and isinstance(audio, bool):
        out["generate_audio"] = audio
    images = _ref_list(args.get("image_refs"), args.get("image_url"), args.get("reference_image_urls"))
    if images:
        out["image_refs"] = images
    if media_type == "video":
        for key, alias in (("video_refs", "video_url"), ("audio_refs", "audio_url")):
            if refs := _ref_list(args.get(key), args.get(alias)):
                out[key] = refs
    if isinstance(args.get("extra"), dict) and args["extra"]:
        out["extra"] = args["extra"]
    return out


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


def _prepare_refs(args: dict[str, Any], task_id: Optional[str]) -> dict[str, Any]:
    out = dict(args)
    for key in ("image_refs", "video_refs", "audio_refs"):
        if out.get(key):
            out[key] = [_inline_ref(r, key.removesuffix("_refs"), task_id) for r in out[key]]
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


def _upload_refs(args: dict[str, Any], rights_confirmed: bool) -> dict[str, Any]:
    keys = [k for k in ("image_refs", "video_refs", "audio_refs")
            if any(str(r).startswith("data:") for r in args.get(k) or [])]
    if not keys:
        return args
    if not rights_confirmed:
        raise MediaRunError(
            "Ask the user to confirm they have the right to use these files (faces, voices, footage), "
            "then call again with rights_confirmed=true.", "rights_confirmation_required")
    out = dict(args)
    for key in keys:
        out[key] = [_upload_data_url(r) if str(r).startswith("data:") else r for r in out[key]]
    return out


# --- portal queue ---------------------------------------------------------------------------------

def _portal_error(res) -> MediaRunError:
    try:
        error = res.json().get("error")
    except Exception:
        error = None
    error = error if isinstance(error, dict) else {}
    code = error.get("code") if isinstance(error.get("code"), str) else None
    raw = error.get("message") if isinstance(error.get("message"), str) else f"HTTP {res.status_code}"
    if not okvevo_is_internal_channel():
        raw = map_public_error(raw, status=res.status_code, error_type=code) or raw
    return MediaRunError(raw, code or "api_error")


def _request(method: str, url: str, **kw):
    import httpx

    token = gateway.ensure_okvevo_id_token()
    if not token:
        raise MediaRunError(SIGN_IN_MSG, "auth_required")
    res = httpx.request(method, url, headers=okvevo_portal_headers(token), timeout=60.0, **kw)
    if res.status_code in (401, 403):
        refreshed = gateway.ensure_okvevo_id_token(force=True)
        if refreshed and refreshed != token:
            res = httpx.request(method, url, headers=okvevo_portal_headers(refreshed), timeout=60.0, **kw)
    return res


def _output_urls(payload: Any) -> list[str]:
    """Every ``url`` / ``*_url`` value in the result, in order.

    ponytail: generic walk over vendor result JSON; a vendor that nests outputs
    under another key name needs a branch here."""
    found: list[str] = []

    def walk(node: Any, key: str = "") -> None:
        if isinstance(node, dict):
            for k, v in node.items():
                walk(v, k)
        elif isinstance(node, list):
            for v in node:
                walk(v, key)
        elif (isinstance(node, str) and node.startswith(("https://", "http://"))
              and (key == "url" or key.endswith("_url") or key in ("images", "videos", "output", "outputs"))
              and node not in found):
            found.append(node)

    walk(payload)
    return found


def _cancel(handle: dict[str, Any]) -> None:
    if handle.get("cancel_url"):
        try:
            _request("PUT", handle["cancel_url"])
        except Exception as exc:
            logger.warning("okvevo media cancel failed: %s", exc)


def run_media(media_type: str, model_id: str, args: dict[str, Any], approved_credits: int,
              run_id: str, *, now=time.monotonic, sleep=time.sleep) -> tuple[list[str], Optional[str]]:
    from tools.interrupt import is_interrupted

    base = gateway.okvevo_gateway_base_url()
    res = _request("POST", f"{base}/media/queue/{model_id}",
                   json={**args, "run_id": run_id, "approved_credits": approved_credits})
    if res.status_code != 200:
        raise _portal_error(res)
    handle = res.json()
    status_url, response_url = handle.get("status_url"), handle.get("response_url")
    if not status_url or not response_url:
        raise MediaRunError("The OkVevo gateway didn't return a job to follow.")
    deadline = now() + _TIMEOUT_S[media_type]
    while True:
        if is_interrupted():
            _cancel(handle)
            raise MediaRunError("Stopped — the generation was cancelled.", "interrupted")
        res = _request("GET", status_url)
        if res.status_code >= 300:
            raise _portal_error(res)
        status = str(res.json().get("status") or "").upper()
        if status == "COMPLETED":
            break
        if status not in ("IN_QUEUE", "IN_PROGRESS"):
            raise MediaRunError(f"The generation stopped ({status or 'no status'}).", "api_error")
        if now() > deadline:
            _cancel(handle)
            raise MediaRunError("This took too long, so OkVevo cancelled it. Try again or pick another model.",
                                "timeout")
        sleep(_POLL_S)
    res = _request("GET", response_url)
    if res.status_code != 200:
        raise _portal_error(res)
    payload = res.json()
    urls = _output_urls(payload)
    # Soul ID trains a character: the result is its id (used later as extra.custom_reference_id).
    character = str(payload.get("id") or "") if model_id == SOUL_ID and isinstance(payload, dict) else ""
    if not urls and not character:
        raise MediaRunError("The model finished but returned no file.", "empty_response")
    return urls, character or None


# --- entry point ----------------------------------------------------------------------------------

def generate_media(media_type: str, args: dict[str, Any], task_id: Optional[str] = None) -> dict[str, Any]:
    canon = canonical_args(media_type, args)
    prompt = canon["prompt"]

    def fail(error: str, error_type: str, model: str = "", **extra: Any) -> dict[str, Any]:
        if media_type == "image":
            body = img_error(error=error, error_type=error_type, provider="okvevo", model=model,
                             prompt=prompt, aspect_ratio=canon.get("aspect_ratio", ""))
        else:
            body = vid_error(error=error, error_type=error_type, provider="okvevo", model=model,
                             prompt=prompt, aspect_ratio=canon.get("aspect_ratio", ""))
        body.update(extra)
        return body

    if not okvevo_fal_available():
        return fail(SIGN_IN_MSG, "auth_required")
    if not prompt:
        return fail("prompt is required.", "missing_prompt")
    try:
        row, problem = resolve_model(media_type, args.get("model"), catalog.call_mode(media_type, canon))
    except catalog.MediaCatalogUnavailable as exc:
        return fail(str(exc), "catalog_unavailable")
    if problem:
        error, error_type = problem.pop("error"), problem.pop("error_type")
        return fail(error, error_type, **problem)
    model_id = str(row["id"])
    try:
        canon = _upload_refs(_prepare_refs(canon, task_id), args.get("rights_confirmed") is True)
    except MediaRunError as exc:
        return fail(str(exc), exc.error_type, model_id)
    run_id = str(args.get("run_id") or "").strip() or str(uuid.uuid4())
    credits, denial, denial_type = gateway.okvevo_media_spend_gate(
        TOOL_FOR[media_type], model_id, str(row.get("display_name") or model_id), canon, run_id)
    if denial:
        return fail(denial, denial_type, model_id)
    try:
        urls, character = run_media(media_type, model_id, canon, credits, run_id)
    except MediaRunError as exc:
        return fail(str(exc), exc.error_type, model_id)
    except Exception as exc:
        logger.warning("okvevo media run failed (%s): %s", model_id, exc, exc_info=True)
        return fail(map_public_error(str(exc)) or "Something went wrong on my end — give that another try.",
                    "api_error", model_id)
    modality = "image" if canon.get("image_refs") else "text"
    extra = {"credits": credits, "run_id": run_id}
    if character:
        extra["character_id"] = character
    if media_type == "image":
        return img_success(image=urls[0] if urls else "", model=model_id, prompt=prompt,
                           aspect_ratio=canon.get("aspect_ratio", ""), provider="okvevo",
                           modality=modality, extra={**extra, "images": urls})
    return vid_success(video=urls[0], model=model_id, prompt=prompt, modality=modality,
                       aspect_ratio=canon.get("aspect_ratio", ""), duration=canon.get("duration") or 0,
                       provider="okvevo", extra=extra)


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


def register_tools(ctx) -> None:
    for media_type, toolset, emoji in (("image", "image_gen", "🎨"), ("video", "video_gen", "🎬")):
        ctx.register_tool(TOOL_FOR[media_type], toolset, tool_schema(media_type), _tool_handler(media_type),
                          check_fn=_tool_check(media_type), emoji=emoji, override=True)
    ctx.register_tool("media_models", "image_gen", MEDIA_MODELS_SCHEMA, handle_media_models,
                      check_fn=okvevo_fal_available, emoji="🗂️")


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
