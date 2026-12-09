"""Overview sheet per category: every asset's frames at sprite size (2x) on era grass, with labels.

Run from the repo root after rendering: uv run --with pillow python art/common/overview.py .
Writes art/preview/<category>.jpg.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(sys.argv[1]); src = root / "art" / "sprites"; out = root / "art" / "preview"
GRASS = {"stone": (0x4A, 0x6B, 0x3A), "bronze": (0x7D, 0x7A, 0x45), "medieval": (0x41, 0x69, 0x3A),
         "gunpowder": (0x56, 0x71, 0x3F), "industrial": (0x5D, 0x66, 0x50)}
ORDER = list(GRASS)
for cat in ["tower", "enemy", "soldier", "building", "ability", "icon", "map"]:
    rows = []
    for era in ORDER:
        d = src / era / cat
        if not d.is_dir(): continue
        for pivot in sorted(d.glob("*.pivot.json")):
            aid = pivot.name[:-len(".pivot.json")]
            frames = sorted(d.glob(f"{aid}_*.png"), key=lambda p: (p.stem.rsplit("_", 2)[1] != "idle", p.stem))
            imgs = [Image.open(p).convert("RGBA") for p in frames]
            box = None
            for im in imgs:
                b = im.getchannel("A").point(lambda a: 255 if a > 2 else 0).getbbox()
                box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
            crops = [im.crop(box) for im in imgs]
            rows.append((f"{era}/{aid}", crops, GRASS[era]))
    if not rows: continue
    pad, label = 8, 18
    W = max(sum(c.width + pad for c in cs) + pad for _, cs, _ in rows)
    H = sum(cs[0].height + label + 2 * pad for _, cs, _ in rows)
    sheet = Image.new("RGBA", (max(W, 260), H), (0x14, 0x11, 0x0F, 255))
    dr = ImageDraw.Draw(sheet); y = 0
    for name, cs, g in rows:
        h = cs[0].height + label + 2 * pad
        sheet.paste(Image.new("RGBA", (sheet.width, h), g + (255,)), (0, y))
        dr.text((pad, y + 3), name, fill=(255, 255, 255, 255))
        x = pad
        for c in cs:
            sheet.alpha_composite(c, (x, y + label + pad)); x += c.width + pad
        y += h
    p = out / f"{cat}.jpg"; sheet.convert("RGB").save(p, quality=82, optimize=True)
    print(cat, sheet.size, p.stat().st_size // 1024, "KB")
