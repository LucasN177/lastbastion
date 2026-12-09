"""Ability icon powderKeg (Pulverfass, gunpowder): a bellied oak keg seen from the front, slightly tilted, with
two dark iron hoops, a thick rope fuse curling up-right from the lid and a big burning flame with sparks at its
end. Replaces drawAbilityIcon 'powderKeg' in src/ui/draw.ts."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()

# Built in the camera-facing plane: screen right = X, screen up = U, toward camera = V; keg tilted by TILT.
el = math.radians(lp.ELEVATION)
U0 = Vector((0, math.cos(el), math.sin(el)))
V = Vector((0, -math.sin(el), math.cos(el)))
TILT = math.radians(-8)  # knob: lean of the keg (negative = top to the right)
X = Vector((1, 0, 0)) * math.cos(TILT) + U0 * math.sin(TILT)
U = U0 * math.cos(TILT) - Vector((1, 0, 0)) * math.sin(TILT)
OX, OY = -0.38, -0.32  # composition offset (centring knob)
S = 0.82  # overall size knob
# local frame: x = screen right, y = away from camera, z = keg axis (screen up); slight forward pitch shows the lid
F = Matrix((X * S, -V * S, U * S)).transposed().to_4x4() @ M(rot=(math.radians(18), 0, 0))
F.translation = Vector((OX, 0, 0)) + U0 * OY


def at(x, y, z, rot=(0, 0, 0), scale=None):
    return F @ M(loc=(x, y, z), rot=rot, scale=scale)


H, RE, RB = 1.0, 0.78, 0.95  # half height, end radius, belly radius
SEG = 10
part("keg_lo", mat("keg", "wood"), lambda bm: cyl(bm, RE, H, at(0, 0, -H), r2=RB, segs=SEG))
part("keg_hi", mat("keg", "wood"), lambda bm: cyl(bm, RB, H, at(0, 0, 0), r2=RE, segs=SEG))
part("lid", mat("lid", "oak"), lambda bm: cyl(bm, RE * 0.86, 0.06, at(0, 0, H - 0.02), segs=SEG))
# iron hoops near both ends and a thin one on the belly
for k, (z, r, h) in enumerate(((-H + 0.12, RE + 0.06, 0.20), (H - 0.32, RE + 0.10, 0.20), (-0.08, RB + 0.03, 0.16))):
    part(f"hoop{k}", mat("iron"), lambda bm, z=z, r=r, h=h: cyl(bm, r, h, at(0, 0, z), segs=SEG))

# fuse: three thick rope segments curling up-right from the lid
pts = [(0.15, H), (0.45, H + 0.35), (0.85, H + 0.55), (1.20, H + 0.62)]
for k in range(3):
    (x0, z0), (x1, z1) = pts[k], pts[k + 1]
    a = math.atan2(x1 - x0, z1 - z0)
    ln = math.hypot(x1 - x0, z1 - z0) + 0.06
    part(f"fuse{k}", mat("rope"), lambda bm, x0=x0, z0=z0, a=a, ln=ln: cyl(bm, 0.12, ln, at(x0, -0.1, z0, rot=(0, a, 0)), segs=6))

# flame at the fuse end: orange teardrop, yellow core, chunky sparks
fx, fz = pts[-1]
part("fire", mat("fire", emit=1.0), lambda bm: ball(bm, 0.30, at(fx + 0.05, -0.3, fz + 0.12, scale=(1, 0.8, 1.45))))
part("flame", mat("flame", emit=1.6), lambda bm: ball(bm, 0.16, at(fx + 0.05, -0.6, fz + 0.06, scale=(1, 1, 1.4))))
for k, (dx, dz, s) in enumerate(((-0.45, 0.30, 0.10), (0.42, 0.42, 0.09), (0.30, -0.32, 0.08))):
    part(f"spark{k}", mat("flame", emit=1.6), lambda bm, dx=dx, dz=dz, s=s: ball(bm, s, at(fx + dx, -0.5, fz + dz)))

frames = lp.render("gunpowder", "ability", "powderKeg", {"idle": 1}, lambda s, i, n: None, shadow=False)
lp.contact_sheet([("gunpowder", frames, lp.CANVAS["ability"][1])], lp.PREVIEW / "ability" / "powderKeg.png")
