"""Map preview: one real level per era composed from the rendered map sprites, at game size (1x), the way
GameScene lays them out (src/ui/mapLayout.ts): ground tiled from (0, 0), lane strips and corners, decorations,
slot plinths and, where rendered, a few towers and enemies. Missing pieces fall back to flat colours.

Run from the repo root after rendering: uv run --with pillow python art/common/map_preview.py [era ...]
Writes art/preview/map/<era>.png (gitignored scratch) for review at real size.
"""
import json
import random
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1].parent
SRC = ROOT / "art" / "sprites"
OUT = ROOT / "art" / "preview" / "map"
THEME = {
    "stone": ("#4a6b3a", "#b08d57", "#8a6c3f"), "bronze": ("#7d7a45", "#c9a66b", "#9c7c48"),
    "medieval": ("#41693a", "#8f8a80", "#66625a"), "gunpowder": ("#56713f", "#9a8a6a", "#6f6248"),
    "industrial": ("#5d6650", "#6f6862", "#4a4541"),
}
W, H, BAND, TILE = 1280, 720, 72, 64


def levels():
    src = (ROOT / "src" / "config" / "levels.ts").read_text(encoding="utf-8")
    for m in re.finditer(r"export const (\w+): LevelDefinition = \{(.*?)\n\};", src, re.S):
        body = m.group(2)
        era = re.search(r"era: '(\w+)'", body).group(1)
        path = [(int(x), int(y)) for x, y in re.findall(r"\{ x: (-?\d+), y: (-?\d+) \}", re.search(r"path: \[(.*?)\]", body, re.S).group(1))]
        slots = [(int(x), int(y)) for x, y in re.findall(r"x: (-?\d+), y: (-?\d+) \}", re.search(r"slots: \[(.*?)\]", body, re.S).group(1))]
        yield m.group(1), era, path, slots


def frames(era, category, asset_id):
    """Frames of an asset at game size plus its pivot in game px; searches this era, then earlier ones."""
    eras = list(THEME)
    for e in reversed(eras[: eras.index(era) + 1]):
        d = SRC / e / category
        pngs = sorted(d.glob(f"{asset_id}_idle_*.png"), key=lambda p: int(p.stem.rsplit("_", 1)[1]))
        if pngs:
            pv = json.loads((d / f"{asset_id}.pivot.json").read_text())
            imgs = [Image.open(p).convert("RGBA") for p in pngs]
            imgs = [i.resize((i.width // 2, i.height // 2), Image.LANCZOS) for i in imgs]
            return imgs, (pv["x"] * imgs[0].width, pv["y"] * imgs[0].height)
    return [], (0, 0)


def stamp(img, frame, pivot, x, y):
    img.alpha_composite(frame, (round(x - pivot[0]), round(y - pivot[1])))


def dist_to_path(path, x, y):
    best = 1e9
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        dx, dy = bx - ax, by - ay
        t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy or 1)))
        best = min(best, ((ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2) ** 0.5)
    return best


def side(a, b):
    """Compass side of b as seen from a (screen y grows downwards)."""
    return ("E" if b[0] > a[0] else "W") if b[1] == a[1] else ("S" if b[1] > a[1] else "N")


def compose(era, path, slots, seed=7):
    grass, pathc, edge = THEME[era]
    img = Image.new("RGBA", (W, H), grass)
    ground, _ = frames(era, "map", "ground")
    if ground:
        g = ground[0]
        for y in range(0, H, g.height):
            for x in range(0, W, g.width):
                img.alpha_composite(g, (x, y))

    rnd = random.Random(seed)
    small, sp = frames(era, "map", "decoSmall")
    large, lp_ = frames(era, "map", "decoLarge")
    decos = []
    for _ in range(90 if small else 0):
        x, y = rnd.uniform(0, W), rnd.uniform(72, H)
        if dist_to_path(path, x, y) > 44 and all((x - sx) ** 2 + (y - sy) ** 2 > 40 ** 2 for sx, sy in slots):
            decos.append((y, x, rnd.choice(small), sp))
    for _ in range(14 if large else 0):
        x, y = rnd.uniform(0, W), rnd.uniform(72, H)
        if dist_to_path(path, x, y) > 80 and all((x - sx) ** 2 + (y - sy) ** 2 > 60 ** 2 for sx, sy in slots):
            decos.append((y, x, rnd.choice(large), lp_))

    lane_h, _ = frames(era, "map", "laneH")
    lane_v, _ = frames(era, "map", "laneV")
    d = ImageDraw.Draw(img)
    for (ax, ay), (bx, by) in zip(path, path[1:]):
        x0, x1, y0, y1 = min(ax, bx), max(ax, bx), min(ay, by), max(ay, by)
        tile = lane_h if ay == by else lane_v
        if not tile:
            d.rectangle((x0 - 30, y0 - 30, x1 + 30, y1 + 30), fill=edge)
            d.rectangle((x0 - 24, y0 - 24, x1 + 24, y1 + 24), fill=pathc)
            continue
        t = tile[0]
        strip = Image.new("RGBA", (x1 - x0 + (BAND if ay != by else 0), y1 - y0 + (BAND if ay == by else 0)))
        if ay == by:  # tiles are world-aligned: tile k covers x = k*TILE .. (k+1)*TILE
            for x in range(x0 // TILE * TILE, x1, TILE):
                strip.paste(t, (x - x0, 0))
            img.alpha_composite(strip, (x0, y0 - BAND // 2))
        else:
            for y in range(y0 // TILE * TILE, y1, TILE):
                strip.paste(t, (0, y - y0))
            img.alpha_composite(strip, (x0 - BAND // 2, y0))
    for a, b, c in zip(path, path[1:], path[2:]):
        sides = {side(b, a), side(b, c)}
        name = "corner" + "".join(s for s in "NS" if s in sides) + "".join(s for s in "EW" if s in sides)
        corner, _ = frames(era, "map", name)
        if corner:
            img.alpha_composite(corner[0], (b[0] - BAND // 2, b[1] - BAND // 2))

    slot, slp = frames(era, "map", "slot")
    towers = sorted((SRC / era / "tower").glob("*.pivot.json")) if (SRC / era / "tower").is_dir() else []
    things = list(decos)
    for i, (sx, sy) in enumerate(slots):
        if slot:
            things.append((sy - 0.1, sx, slot[0], slp))
        else:
            d.ellipse((sx - 30, sy - 30, sx + 30, sy + 30), outline="#c8a165", width=3)
        if towers and i % 3 == 0:
            tf, tp = frames(era, "tower", towers[i % len(towers)].name[: -len(".pivot.json")])
            things.append((sy, sx, tf[0], tp))
    for y, x, f, p in sorted(things, key=lambda t: t[0]):
        stamp(img, f, p, x, y)
    return img


def main():
    want = sys.argv[1:] or list(THEME)
    OUT.mkdir(parents=True, exist_ok=True)
    seen = set()
    for name, era, path, slots in levels():
        if era in want and era not in seen:
            seen.add(era)
            p = OUT / f"{era}.png"
            compose(era, path, slots).convert("RGB").save(p)
            print(json.dumps({"map_preview": str(p), "level": name}))


if __name__ == "__main__":
    main()
