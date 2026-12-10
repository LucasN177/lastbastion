"""Packs the rendered sprite frames into one WebP atlas per era (DESIGN.md 7.5).

Run from the repo root after rendering the assets (needs Pillow, not Blender):
  uv run --with pillow python art/common/pack_atlas.py

Reads  art/sprites/<era>/<category>/<id>_<state>_<frame>.png and <id>.pivot.json
Writes public/sprites/<era>.webp + <era>.json (Phaser JSON hash: trimmed frames, pivot = anchor)
       and lists the eras in public/sprites/index.json.
Map tiles ("tile": true in the pivot file) stay untrimmed, and every frame's edge pixels are copied into the
gap around it, so repeated tiles show no seams when the GPU samples across the frame edge.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "art" / "sprites"
OUT = ROOT / "public" / "sprites"
ERAS = ["stone", "bronze", "medieval", "gunpowder", "industrial", "modern", "future"]
WIDTH = 2048
PAD = 4      # gap between frames; EXTRUDE px of it repeat the frame edge
EXTRUDE = 1
QUALITY = 88
LIMIT = 1.5 * 1024 * 1024


def frames_of(era_dir):
    for png in sorted(era_dir.glob("*/*.png")):
        category = png.parent.name
        asset = png.stem.rsplit("_", 2)[0]
        pivot = json.loads((png.parent / f"{asset}.pivot.json").read_text())
        img = Image.open(png).convert("RGBA")
        box = (0, 0, *img.size) if pivot.pop("tile", False) else             img.getchannel("A").point(lambda a: 255 if a > 2 else 0).getbbox() or (0, 0, 1, 1)
        yield f"{era_dir.name}/{category}/{png.stem}", img, box, pivot


def shelf_pack(sizes, width):
    """Shelf packing, tallest first. Returns positions and the used height."""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1])
    pos, x, y, shelf = [None] * len(sizes), EXTRUDE, EXTRUDE, 0
    for i in order:
        w, h = sizes[i]
        if x + w + EXTRUDE > width:
            x, y, shelf = EXTRUDE, y + shelf + PAD, 0
        pos[i] = (x, y)
        x += w + PAD
        shelf = max(shelf, h)
    return pos, y + shelf + EXTRUDE


def pack(era):
    items = list(frames_of(SRC / era))
    sizes = [(b[2] - b[0], b[3] - b[1]) for _, _, b, _ in items]
    pos, height = shelf_pack(sizes, WIDTH)
    atlas = Image.new("RGBA", (WIDTH, height), (0, 0, 0, 0))
    frames = {}
    for (name, img, box, pivot), (w, h), (x, y) in zip(items, sizes, pos):
        crop = img.crop(box)
        atlas.paste(crop, (x, y))
        for k in range(1, EXTRUDE + 1):  # repeat the edge pixels into the gap; the rows include the corners
            atlas.paste(crop.crop((0, 0, 1, h)), (x - k, y))
            atlas.paste(crop.crop((w - 1, 0, w, h)), (x + w - 1 + k, y))
        for k in range(1, EXTRUDE + 1):
            atlas.paste(atlas.crop((x - EXTRUDE, y, x + w + EXTRUDE, y + 1)), (x - EXTRUDE, y - k))
            atlas.paste(atlas.crop((x - EXTRUDE, y + h - 1, x + w + EXTRUDE, y + h)), (x - EXTRUDE, y + h - 1 + k))
        frames[name] = {
            "frame": {"x": x, "y": y, "w": w, "h": h},
            "rotated": False,
            "trimmed": (w, h) != img.size,
            "spriteSourceSize": {"x": box[0], "y": box[1], "w": w, "h": h},
            "sourceSize": {"w": img.size[0], "h": img.size[1]},
            "pivot": pivot,
        }
    webp = OUT / f"{era}.webp"
    atlas.save(webp, "WEBP", quality=QUALITY, alpha_quality=100, method=6)
    (OUT / f"{era}.json").write_text(json.dumps({"frames": frames, "meta": {
        "image": f"{era}.webp", "format": "RGBA8888", "size": {"w": WIDTH, "h": height}, "scale": "1"}}, indent=1) + "\n", newline="\n")
    size = webp.stat().st_size
    print(json.dumps({"era": era, "frames": len(frames), "atlas": [WIDTH, height], "kb": round(size / 1024), "ok": size < LIMIT}))
    return size < LIMIT


def main():
    eras = [e for e in ERAS if (SRC / e).is_dir() and any((SRC / e).glob("*/*.png"))]
    ok = all([pack(e) for e in eras])
    (OUT / "index.json").write_text(json.dumps({"eras": eras}, indent=2) + "\n", newline="\n")
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
