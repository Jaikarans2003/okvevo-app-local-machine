"""OkVevo media catalog — 10-minute disk cache, ETag revalidation, stale fallback, picker route."""

from __future__ import annotations

import httpx
import pytest

from plugins.okvevo import media_catalog as catalog

ROWS = [{"id": "flux-2-klein-9b", "type": "image", "modes": ["text_to_image"], "credits": 40}]


@pytest.fixture
def portal(monkeypatch, tmp_path):
    monkeypatch.setattr(catalog, "_cache_path", lambda: tmp_path / "cache" / "okvevo-media-models.json")
    monkeypatch.setattr("plugins.okvevo.gateway.ensure_okvevo_id_token", lambda **_k: "tok")
    monkeypatch.setattr("plugins.okvevo.gateway.okvevo_gateway_base_url", lambda: "https://p/api/gateway")
    calls = []
    replies = []

    def get(url, token, etag):
        calls.append(etag)
        status, body, headers = replies.pop(0)
        if isinstance(status, Exception):
            raise status
        return httpx.Response(status, json=body, headers=headers, request=httpx.Request("GET", url))

    monkeypatch.setattr(catalog, "_get", get)
    return calls, replies


def test_ttl_etag_and_stale_fallback(portal):
    calls, replies = portal
    replies.append((200, {"data": ROWS}, {"etag": '"v1"'}))
    assert catalog.fetch_media_models(now=1000) == ROWS
    assert catalog.fetch_media_models(now=1000 + catalog.CACHE_TTL_S - 1) == ROWS
    assert calls == [""], "within the TTL the disk cache answers"

    replies.append((304, None, {}))
    assert catalog.fetch_media_models(now=1000 + catalog.CACHE_TTL_S + 1) == ROWS
    assert calls[-1] == '"v1"', "revalidates with the ETag exactly as the portal sent it"

    replies.append((httpx.ConnectError("down"), None, {}))
    assert catalog.fetch_media_models(force=True, now=5000) == ROWS, "portal down → last good copy"


def test_no_cache_and_portal_down_is_unavailable(portal):
    _calls, replies = portal
    replies.append((502, {"error": {"message": "x"}}, {}))
    with pytest.raises(catalog.MediaCatalogUnavailable):
        catalog.fetch_media_models(now=1)


def test_legacy_ids_map_like_the_portal():
    assert catalog.legacy_canonical_id("fal-ai/flux-2/klein/9b") == "flux-2-klein-9b"
    assert catalog.legacy_canonical_id("fal-ai/kling-video/v3/pro/image-to-video") == "kling-video-v3-pro-image-to-video"


def test_picker_route_serves_full_rows(monkeypatch):
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from plugins.okvevo.dashboard.plugin_api import router

    seen = {}

    def models_of(media_type=None, *, force=False, **_k):
        seen.update(type=media_type, force=force)
        return ROWS

    monkeypatch.setattr(catalog, "models_of", models_of)
    app = FastAPI()
    app.include_router(router, prefix="/api/plugins/okvevo")
    client = TestClient(app)
    res = client.get("/api/plugins/okvevo/media-models?type=image&refresh=true")
    assert res.status_code == 200 and res.json() == {"models": ROWS}
    assert seen == {"type": "image", "force": True}
    assert client.get("/api/plugins/okvevo/media-models?type=audio").status_code == 400
