"""Build-menu icon troops (Truppen): a heater shield in team blue, dark blue rim, the face folded along a
centre ridge so the left half is lit and the right half shaded. Shown at 22 game px."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import mat, part
from mathutils import Vector

lp.setup()
el = math.radians(lp.ICON_ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))   # screen up
V = Vector((0, -math.sin(el), math.cos(el)))  # toward the camera
X = Vector((1, 0, 0))

# Heater outline (screen x, y), clockwise from top left; mirrored halves.
HALF = [(0.0, 0.66), (0.58, 0.66), (0.58, 0.12), (0.34, -0.36), (0.0, -0.7)]


def outline(s):
    right = [(x * s, y * s) for x, y in HALF]
    return right + [(-x, y) for x, y in reversed(right[1:-1])]


def rim(bm):
    pts = outline(1.0)
    front = [bm.verts.new(X * x + U * y) for x, y in pts]
    back = [bm.verts.new(X * x + U * y - V * 0.14) for x, y in pts]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for k in range(len(pts)):
        n = (k + 1) % len(pts)
        bm.faces.new((front[k], back[k], back[n], front[n]))


def face(bm):
    """Two planar halves meeting in a raised ridge: depth = ridge - slope * |x|."""
    half = [(x * 0.8, y * 0.8 + 0.01) for x, y in HALF]
    ridge, slope = 0.2, 0.22
    for side in (1, -1):
        vs = [bm.verts.new(X * (x * side) + U * y + V * (ridge - slope * x)) for x, y in half]
        base = [bm.verts.new(X * (x * side) + U * y) for x, y in half]
        bm.faces.new(vs if side == 1 else vs[::-1])
        bm.faces.new(base[::-1] if side == 1 else base)
        for k in range(len(half) - 1):
            q = (vs[k], base[k], base[k + 1], vs[k + 1])
            bm.faces.new(q if side == 1 else q[::-1])
        bm.faces.new((vs[-1], base[-1], base[0], vs[0]) if side == 1 else (vs[0], base[0], base[-1], vs[-1]))


part("rim", mat("team_dark"), rim)
part("face", mat("team"), face)

frames = lp.render("stone", "icon", "troops", {"idle": 1}, lambda s, i, n: None,
                   elevation=lp.ICON_ELEVATION, shadow=False)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "troops.png")
