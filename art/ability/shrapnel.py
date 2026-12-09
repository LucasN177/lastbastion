"""Ability icon shrapnel (Schrapnell, industrial): an olive artillery shell with a copper driving band, slightly
tilted, its brass nose bursting in a flame flash; chunky steel splinters fly out in a fan above it.
Replaces drawAbilityIcon 'shrapnel' in src/ui/draw.ts."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import M, ball, cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()

# Built in the camera-facing plane: screen right = X, screen up = U, toward camera = V.
el = math.radians(lp.ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))
V = Vector((0, -math.sin(el), math.cos(el)))
OX, OY = 0.17, 0.12  # composition offset (centring knob)
S = 0.8  # overall size knob
F = Matrix((Vector((S, 0, 0)), -V * S, U * S)).transposed().to_4x4()  # x = right, y = away, z = up
F.translation = Vector((OX, 0, 0)) + U * OY
TILT = math.radians(12)  # knob: shell lean (positive = top to the left)


def at(x, y, z, rot=(0, 0, 0), scale=None):
    return F @ M(loc=(x, y, z), rot=rot, scale=scale)


# shell: frame tilted about the view axis, base at screen (0.1, -1.55)
SH = F @ M(loc=(0.05, 0, -1.75), rot=(0, -TILT, 0))
R, BODY = 0.48, 1.45
part("body", mat("shell", 0x6B6A45), lambda bm: cyl(bm, R, BODY, SH, segs=8))
part("band", mat("band", "bronze"), lambda bm: cyl(bm, R + 0.05, 0.16, SH @ M(loc=(0, 0, 0.18)), segs=8))
part("base", mat("base", "brass"), lambda bm: cyl(bm, R + 0.02, 0.10, SH, segs=8))
# torn rim where the nose blew off: jagged ring of short brass teeth
for k in range(6):
    a = k / 6 * math.tau + 0.3
    part(f"tooth{k}", mat("tooth", 0x55553A),
         lambda bm, a=a, k=k: cyl(bm, 0.13, 0.16 + 0.10 * (k % 2), SH @ M(loc=(math.cos(a) * 0.32, math.sin(a) * 0.32, BODY - 0.02)),
                                  r2=0, segs=4))

# burst flash centred just above the open top
TOP = (SH @ Vector((0, 0, BODY + 0.25)))
part("flash", mat("fire", emit=1.0), lambda bm: ball(bm, 0.48, M(scale=(1.25, 0.6, 1.0))), loc=TOP + V * 0.2)
part("core", mat("flame", emit=1.6), lambda bm: ball(bm, 0.26, M(scale=(1.2, 0.6, 1.0))), loc=TOP + V * 0.55)

# splinters: elongated angular shards in a fan, pointing away from the burst
fx, fz = TOP.x, (TOP - F.translation).dot(U) / S  # burst centre in frame units
rnd = random.Random(4)
for k, (ang, dist, r) in enumerate(((172, 1.20, 0.17), (128, 1.45, 0.23), (88, 1.15, 0.18),
                                    (50, 1.50, 0.23), (8, 1.25, 0.17), (-28, 1.05, 0.14))):
    a = math.radians(ang)

    def build(bm, r=r, seed=k):
        q = random.Random(seed)
        bmesh.ops.create_icosphere(bm, subdivisions=0, radius=r)
        for v in bm.verts:
            v.co *= q.uniform(0.8, 1.2)
            v.co.x *= 2.0 if v.co.x > 0 else 1.2  # sharp leading point
    x = (fx - OX) / S + math.cos(a) * dist
    z = fz + math.sin(a) * dist
    part(f"shard{k}", mat("shard", "steel", metal=0.3, rough=0.5), build,
         loc=F @ Vector((x, -0.4, z)), rot=(F.to_3x3() @ M(rot=(rnd.uniform(-0.4, 0.4), -a, 0)).to_3x3()).to_euler())
    # short flame trail behind each shard
    part(f"trail{k}", mat("fire", emit=1.0), lambda bm: ball(bm, r * 0.55, M(scale=(1.6, 0.7, 0.7))),
         loc=F @ Vector((x - math.cos(a) * r * 2.2, -0.2, z - math.sin(a) * r * 2.2)),
         rot=(F.to_3x3() @ M(rot=(0, -a, 0)).to_3x3()).to_euler())

frames = lp.render("industrial", "ability", "shrapnel", {"idle": 1}, lambda s, i, n: None, shadow=False)
lp.contact_sheet([("industrial", frames, lp.CANVAS["ability"][1])], lp.PREVIEW / "ability" / "shrapnel.png")
