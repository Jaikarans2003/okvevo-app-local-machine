"""OkVevo dashboard backend, mounted at /api/plugins/okvevo/.

Serves the cached OkVevo media catalog to the desktop model picker (A6) with
the full row (credits, sale, countdown) the upstream models endpoint drops.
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
