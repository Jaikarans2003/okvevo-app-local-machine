#!/usr/bin/env python3
"""Generate OkVevo MSIX Appx logos under brand/assets (overlay source).

Same filename/size catalog as scripts/generate_icons.py APPX_* so before-build
stageMsixAssets + makepri get OkVevo tiles after overlayBrandAssets. Does not
touch apps/desktop/assets/appx (upstream Hermes tree).
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "brand/assets/apps/desktop/assets/appx"
MASTER = ROOT / "brand/assets/apps/desktop/assets/okvevo.png"

SCALES = (100, 125, 150, 200, 400)
TARGET_SIZES = (16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256)
LOGOS: dict[str, int | tuple[int, int]] = {
    "Square44x44Logo": 44,
    "Square150x150Logo": 150,
    "StoreLogo": 50,
    "Wide310x150Logo": (310, 150),
}
ALTFORMS = ("", "_altform-unplated", "_altform-lightunplated")


def scaled(base: int, scale: int) -> int:
    return math.ceil(base * scale / 100 - 1e-9)


def fit(master: Image.Image, size: int) -> Image.Image:
    mark = master.copy()
    mark.thumbnail((size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    x = (size - mark.width) // 2
    y = (size - mark.height) // 2
    canvas.paste(mark, (x, y), mark)
    return canvas


def wide(master: Image.Image, w: int, h: int, tile: int) -> Image.Image:
    mark = fit(master, tile)
    canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    x = (w - mark.width) // 2
    y = (h - mark.height) // 2
    canvas.paste(mark, (x, y), mark)
    return canvas


def main() -> int:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else MASTER
    if not src.is_file():
        print(f"missing master: {src}", file=sys.stderr)
        return 1
    master = Image.open(src).convert("RGBA")
    if master.size != (1024, 1024):
        print(f"master must be 1024x1024, got {master.size}", file=sys.stderr)
        return 1
    OUT.mkdir(parents=True, exist_ok=True)
    written = 0
    for name, base in LOGOS.items():
        for scale in SCALES:
            qualifier = "" if scale == 100 else f".scale-{scale}"
            path = OUT / f"{name}{qualifier}.png"
            if isinstance(base, tuple):
                bw, bh = base
                img = wide(master, scaled(bw, scale), scaled(bh, scale), scaled(100, scale))
            else:
                img = fit(master, scaled(base, scale))
            img.save(path, "PNG")
            written += 1
    for size in TARGET_SIZES:
        mark = fit(master, size)
        for suffix in ALTFORMS:
            path = OUT / f"Square44x44Logo.targetsize-{size}{suffix}.png"
            mark.save(path, "PNG")
            written += 1
    print(f"wrote {written} PNGs → {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
