"""Sync canary: every upstream-owned helper the okvevo plugins reuse, pinned.

The upstream-reset rule is that ``plugins/okvevo*`` never edits upstream
files; the cost is that these imports are upstream's private internals. When
an upstream sync renames or reshapes one, THIS file must fail — fix the
okvevo plugin in the same sync commit (see docs/okvevo/SYNC.md), never the
upstream file.
"""

from __future__ import annotations

import inspect


def test_media_tool_override_seams():
    """C1: plugins/okvevo overrides image_generate / video_generate and falls back
    to (or reuses) these upstream entry points. See docs/okvevo/FORK-INVENTORY.md."""
    import tools.image_generation_tool as img_tool
    import tools.video_generation_tool as vid_tool
    from hermes_cli.plugins import PluginContext
    from tools.registry import registry

    for tool, toolset in (("image_generate", "image_gen"), ("video_generate", "video_gen")):
        entry = registry.get_entry(tool)
        assert entry is not None and entry.toolset == toolset, f"upstream {tool} moved"
    for fn in (img_tool._handle_image_generate, vid_tool._handle_video_generate):
        assert list(inspect.signature(fn).parameters)[:1] == ["args"]
    import tools.image_source as src
    from model_tools import _run_async

    assert "permitted" in inspect.signature(src.resolve_local_source_to_data_url).parameters
    for helper in (src._guard_credential_read, src._permitted_host_read_target, src._read_host_bytes_bounded):
        assert callable(helper)
    assert issubclass(src.NotAnImage, src.ImageResolutionError)
    assert callable(img_tool._postprocess_image_generate_result)
    assert callable(img_tool.check_image_generation_requirements)
    assert callable(vid_tool.check_video_generation_requirements)
    assert "override" in inspect.signature(PluginContext.register_tool).parameters
    from tools.approval import is_approval_bypass_active, request_tool_approval

    assert "rule_key" in inspect.signature(request_tool_approval).parameters


def test_dashboard_plugin_api_seam():
    """A6: the picker reads /api/plugins/okvevo/media-models from plugins/okvevo/dashboard."""
    from hermes_cli.web_server_dashboard import _discover_dashboard_plugins

    entry = next(p for p in _discover_dashboard_plugins() if p["name"] == "okvevo")
    assert entry["source"] == "bundled" and entry["has_api"] and entry["tab"].get("hidden") is True


def test_web_seams():
    from plugins.web._common import (
        SEARCH_LIMIT_CAP,
        BaseWebSearchProvider,
        http_status_detail,
        run_extract,
        run_search,
        setup_schema,
    )
    from plugins.web.tavily.provider import (
        _normalize_tavily_documents,
        _normalize_tavily_search_results,
    )


def test_provider_hook_seams():
    """The transport must apply profile top-level kwargs AFTER the base model
    kwarg (that ordering is what makes the Auto wire-model swap work), and the
    plugin error-classification hook must exist."""
    import agent.transports.chat_completions as cc
    from hermes_cli.plugins import get_plugin_error_classification

    src = inspect.getsource(cc.ChatCompletionsTransport._build_kwargs_from_profile)
    assert "api_kwargs.update(top_level_from_profile)" in src, (
        "transport no longer merges profile top-level kwargs over base kwargs — "
        "the okvevo Auto alias wire swap depends on this"
    )


def test_approval_seams():
    from tools.approval import is_approval_bypass_active, request_tool_approval

    params = inspect.signature(request_tool_approval).parameters
    assert "rule_key" in params
