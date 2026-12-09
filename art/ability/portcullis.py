"""Ability icon portcullis (Fallgitter, medieval): heavy iron grid seen from the front, slightly tilted,
4 thick bars ending in big steel spikes that bite into the ground; dust puffs and stone chips at the impact.
Replaces drawAbilityIcon 'portcullis' in src/ui/draw.ts."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()

# Built in the camera-facing plane: screen right = X, screen up = U, toward camera = V; grid tilted by TILT.
el = math.radians(lp.ELEVATION)
U0 = Vector((0, math.cos(el), math.sin(el)))
V = Vector((0, -math.sin(el), math.cos(el)))
TILT = math.radians(-7)
X = Vector((1, 0, 0)) * math.cos(TILT) + U0 * math.sin(TILT)
U = U0 * math.cos(TILT) - Vector((1, 0, 0)) * math.sin(TILT)
OX, OY = 0.03, 0.17  # composition offset (centring knob)
S = 0.87  # overall size knob
# local frame: x = screen right, y = away from camera (-V), z = screen up (right-handed)
F = Matrix((X * S, -V * S, U * S)).transposed().to_4x4()
F.translation = Vector((OX, 0, 0)) + U0 * OY


def at(sx, sy, d=0.0, rot=(0, 0, 0), scale=None):
    """Matrix in the grid plane; d > 0 = toward the camera."""
    return F @ M(loc=(sx, -d, sy), rot=rot, scale=scale)


def scr(sx, sy, d=0.0):
    """Untilted screen point (for dust, chips, ground)."""
    return Vector((sx * S + OX, 0, 0)) + U0 * (sy * S + OY) + V * d


IRON, STEEL = mat("iron"), mat("steel")
BAR_W, PITCH = 0.30, 0.80
XS = [(i - 1.5) * PITCH for i in range(4)]
TOP, BOT = 1.30, -0.80

for k, sx in enumerate(XS):
    part(f"bar{k}", IRON, lambda bm, sx=sx: box(bm, (BAR_W, 0.26, TOP - BOT), at(sx, BOT)))
    # lit left edge strip so the light reads on the dark iron
    part(f"edge{k}", STEEL, lambda bm, sx=sx: box(bm, (0.08, 0.05, TOP - BOT - 0.04),
                                                 at(sx - BAR_W / 2 + 0.05, BOT + 0.02, 0.14)))
    # big 4-sided spike pointing down
    part(f"spike{k}", STEEL, lambda bm, sx=sx: cyl(bm, 0.25, 0.50, at(sx, BOT + 0.02, 0, rot=(math.pi, 0, math.pi / 4)),
                                                  r2=0, segs=4))

for j, sy in enumerate((0.95, 0.25, -0.45)):
    part(f"cross{j}", IRON, lambda bm, sy=sy: box(bm, (XS[-1] - XS[0] + BAR_W + 0.20, 0.24, 0.28),
                                                 at(0, sy - 0.14, 0.18)))
    for k, sx in enumerate(XS):
        part(f"rivet{j}{k}", STEEL, lambda bm, sx=sx, sy=sy: ball(bm, 0.10, at(sx, sy, 0.32), segs=5))

# impact: cobble patch the spikes bite into, dust puffs either side, stone chips flying
part("ground", mat("ground", "stone_dark"), lambda bm: cyl(bm, 0.75, 0.08, M(scale=(2.0 * S, S, 1)), segs=8),
     loc=scr(-0.05, -1.35, -0.4))
for k, (sx, sy, s) in enumerate(((-1.35, -1.25, 0.24), (1.32, -1.35, 0.22), (0.0, -1.42, 0.18))):
    part(f"puff{k}", mat("puff", 0xC9B79C), lambda bm, s=s: ball(bm, s, M(scale=(1.6 * S, S, 0.8 * S))), loc=scr(sx, sy, 0.6))


def chip(name, sx, sy, r, seed):
    rnd = random.Random(seed)

    def build(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=0, radius=r * S)
        for v in bm.verts:
            v.co *= rnd.uniform(0.85, 1.15)
    part(name, mat("chip", "stone"), build, loc=scr(sx, sy, 0.7), rot=(rnd.uniform(0, 3),) * 3)


chip("chip1", -1.55, -0.70, 0.12, 3)
chip("chip2", 1.55, -0.85, 0.11, 5)

frames = lp.render("medieval", "ability", "portcullis", {"idle": 1}, lambda s, i, n: None, shadow=False)
lp.contact_sheet([("medieval", frames, lp.CANVAS["ability"][1])], lp.PREVIEW / "ability" / "portcullis.png")
