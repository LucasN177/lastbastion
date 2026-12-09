"""Ability icon rockfall (Steinhagel, stone age): three angular boulders falling on a diagonal
top-right -> bottom-left with clear gaps, the lowest one smashing into a ground patch with dust puffs and flying chips.
Replaces drawAbilityIcon 'rockfall' in src/ui/draw.ts."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import M, ball, cyl, mat, part
from mathutils import Vector

lp.setup()

# Icon is built in the camera-facing plane: screen right = +X, screen up = U, toward camera = V.
el = math.radians(lp.ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))
V = Vector((0, -math.sin(el), math.cos(el)))
OX, OY = 0.18, 0.08  # composition offset (centring knob)


def scr(sx, sy, d=0.0):
    return Vector((sx + OX, 0, 0)) + U * (sy + OY) + V * d


def boulder(name, sx, sy, r, color, seed, d=0.0):
    """Angular rock: jittered icosahedron (12 verts, big flat faces), a bit wide."""
    rnd = random.Random(seed)

    def build(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=0, radius=r)
        for v in bm.verts:
            v.co *= rnd.uniform(0.85, 1.15)
            v.co.x *= 1.12
    part(name, mat(name, color), build, loc=scr(sx, sy, d),
         rot=(rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)))


# ground patch (flat, world-horizontal) under the impact
part("ground", mat("ground", 0x6D5238), lambda bm: cyl(bm, 0.55, 0.08, M(scale=(1.4, 1, 1)), segs=8),
     loc=scr(-0.65, -1.08, -0.3))

# boulders on the diagonal with clear gaps; the lowest one is biggest and sits in the patch
boulder("rock_top", 1.0, 1.0, 0.33, 0x8A8378, 5)
boulder("rock_mid", 0.22, 0.26, 0.40, 0x8A8378, 7)
boulder("rock_low", -0.68, -0.70, 0.50, 0x6F6A60, 11, 0.3)

# impact burst: flat pale-brown puffs either side, chips flying out
for k, (sx, sy, s) in enumerate(((-1.25, -0.98, 0.20), (0.0, -1.0, 0.18), (-1.2, -0.55, 0.13))):
    part(f"puff{k}", mat("puff", 0xC9B79C), lambda bm, s=s: ball(bm, s, M(scale=(1.6, 1, 0.8))), loc=scr(sx, sy, 0.6))
boulder("chip1", -1.30, -0.20, 0.13, 0x8A8378, 21, 0.6)
boulder("chip2", 0.15, -0.55, 0.12, 0x8A8378, 23, 0.6)
boulder("chip3", -0.95, 0.05, 0.10, 0x6F6A60, 29, 0.6)

frames = lp.render("stone", "ability", "rockfall", {"idle": 1}, lambda s, i, n: None, shadow=False)
lp.contact_sheet([("stone", frames, lp.CANVAS["ability"][1])], lp.PREVIEW / "ability" / "rockfall.png")
