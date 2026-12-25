"""OkVevo dashboard backend, mounted at /api/plugins/okvevo/.

Serves the cached OkVevo media catalog to the desktop model picker (A6) with
the full row (credits, sale, countdown) the upstream models endpoint drops,
and the account's generations to the Artifacts page.
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException

router = APIRouter()


@router.get("/media-models")
def media_models(type: Optional[str] = None, refresh: bool = False) -> dict:
    from plugins.okvevo.media_catalog import MediaCatalogUnavailable, models_of

    if type not in (None, "image", "video"):
        raise HTTPException(status_code=400, detail="type must be image or video")
    try:
        return {"models": models_of(type, force=refresh)}
    except MediaCatalogUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/media-jobs")
def media_jobs(after: Optional[str] = None) -> dict:
    """The signed-in account's generations from OkVevo, page by page (``next`` resumes)."""
    from plugins.okvevo import gateway
    from plugins.okvevo.media import MediaRunError, _portal_error, _request

    try:
        res = _request("GET", f"{gateway.okvevo_gateway_base_url()}/media/jobs",
                       params={"after": after} if after else None)
        if res.status_code != 200:
            raise _portal_error(res)
        return res.json()
    except MediaRunError as exc:
        raise HTTPException(status_code=401 if exc.error_type == "auth_required" else 502, detail=str(exc)) from exc
