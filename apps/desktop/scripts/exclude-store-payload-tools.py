"""Drop cua-driver from a bundled agent payload (Store MSIX)."""
from __future__ import annotations

import json
import shutil
from pathlib import Path

TOOL = "cua-driver"


def exclude_store_payload_tools(root: Path) -> list[str]:
    removed: list[str] = []
    if not root.is_dir():
        return removed
    for path in sorted(root.rglob("*"), key=lambda p: len(p.parts), reverse=True):
        if TOOL not in path.name.lower():
            continue
        if path.is_dir():
            shutil.rmtree(path)
        elif path.is_file():
            path.unlink()
        removed.append(str(path))
    facts = root / "tools" / "facts.json"
    if facts.is_file():
        data = json.loads(facts.read_text(encoding="utf-8"))
        packages = data.get("packages") or {}
        drop = [name for name in packages if TOOL in name.lower()]
        for name in drop:
            del packages[name]
            removed.append(f"facts:{name}")
        if drop:
            facts.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    manifest = root / "manifest.json"
    if manifest.is_file():
        data = json.loads(manifest.read_text(encoding="utf-8"))
        launchers = data.get("launchers")
        if isinstance(launchers, list):
            kept = [
                item for item in launchers
                if TOOL not in json.dumps(item).lower()
            ]
            if len(kept) != len(launchers):
                data["launchers"] = kept
                manifest.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
                removed.append("manifest:launchers")
    return removed


if __name__ == "__main__":
    root = Path("apps/desktop/build/agent-payload")
    for item in exclude_store_payload_tools(root):
        print(f"excluded {item}")
