"""Damage-type icon fire (Feuer): a chunky faceted flame, red outer tongue with a lick on each side, orange
middle, yellow core in front. Shown at 22 game px in the build menu (colours of IMPACT_COLORS.fire)."""
import math
import random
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


def flame(cx, cy, w, h, d, lean, seed):
    """Teardrop: round low belly, narrowing to a leaning tip. Screen centre (cx, cy) = bottom of the belly."""
    rnd = random.Random(seed)

    def build(bm):
        pt = lambda sx, sy, dz: bm.verts.new(X * sx + U * sy + V * (d + dz))
        bottom = pt(cx, cy, 0)
        rings = []
        for t, rad in ((0.14, 0.44), (0.36, 0.5), (0.6, 0.3), (0.8, 0.13)):
            ring = []
            for k in range(6):
                a = 2 * math.pi * k / 6 + 0.3
                j = rnd.uniform(0.88, 1.12)
                ring.append(pt(cx + lean * t * t * h + math.cos(a) * rad * w * j, cy + t * h,
                               math.sin(a) * rad * w * 0.6 * j))
            rings.append(ring)
        tip = pt(cx + lean * h, cy + h, 0)
        for k in range(6):
            n = (k + 1) % 6
            bm.faces.new((bottom, rings[0][n], rings[0][k]))
            for r0, r1 in zip(rings, rings[1:]):
                bm.faces.new((r0[k], r0[n], r1[n], r1[k]))
            bm.faces.new((rings[-1][k], rings[-1][n], tip))
    return build


O = (0.0, -0.8)  # bottom of the main tongue (centring knob)
red = mat("outer", 0xE25822, emit=0.5)
part("outer", red, flame(O[0], O[1], 0.82, 1.72, 0.0, 0.08, 1))
part("lick_l", red, flame(O[0] - 0.3, O[1] + 0.06, 0.44, 1.0, 0.04, -0.32, 2))
part("lick_r", red, flame(O[0] + 0.3, O[1] + 0.04, 0.4, 0.84, 0.04, 0.3, 5))
part("middle", mat("middle", 0xF28C28, emit=0.6), flame(O[0] + 0.02, O[1] + 0.04, 0.58, 1.2, 0.24, 0.06, 3))
part("core", mat("core", 0xFFD54F, emit=0.7), flame(O[0] + 0.03, O[1] + 0.06, 0.32, 0.68, 0.44, 0.04, 4))

frames = lp.render("stone", "icon", "fire", {"idle": 1}, lambda s, i, n: None,
                   elevation=lp.ICON_ELEVATION, shadow=False)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "fire.png")
