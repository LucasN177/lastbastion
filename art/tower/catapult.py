"""Last Bastion: tower `catapult` (bronze age, Katapult). Low octagonal clay platform carrying a wooden
torsion catapult on four chunky wheels: two side rails with bronze bands, twisted rope bundles at the
pivot, a front stop frame, and a long throwing arm cocked back with a big round stone in its cup
(key silhouette). Spare stones front left, team-blue pennant back right."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part, prism
from mathutils import Matrix, Vector

lp.setup()


def stick(bm, p0, p1, r, r2=None, segs=6):
    """Cylinder from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    m = Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cyl(bm, r, d.length, m, r2=r2, segs=segs)


ROT_Y = (math.pi / 2, 0, 0)     # cylinder axis along Y (wheels, axles, rope bundles)
bronze = mat("bronze", metal=0.3, rough=0.5)

# Clay platform: two octagonal steps.
part("plinth", mat("clay"), lambda bm: cyl(bm, 1.85, 0.16, segs=8), rot=(0, 0, math.pi / 8))
part("plinth_top", mat("plaster"), lambda bm: cyl(bm, 1.7, 0.1, segs=8), loc=(0, 0, 0.16), rot=(0, 0, math.pi / 8))
P = 0.26                         # platform top

# Wheels (front pair prominent) on axles, chassis rails on top.
WR, WX, WY = 0.42, 0.8, 0.72
for y in (-WY, WY):
    for x in (-WX, WX):
        part(f"wheel{x:+}{y:+}", mat("wood_dark"), lambda bm: cyl(bm, WR, 0.2, M((0, 0, -0.1)), segs=8),
             loc=(x, y, P + WR), rot=ROT_Y)
        part(f"hub{x:+}{y:+}", bronze, lambda bm: cyl(bm, 0.14, 0.3, M((0, 0, -0.15)), segs=6),
             loc=(x, y, P + WR), rot=ROT_Y)
CZ = P + WR + 0.05               # chassis bottom
for y in (-0.45, 0.45):
    part(f"rail{y:+}", mat("wood"), lambda bm: box(bm, (2.3, 0.26, 0.28)), loc=(0, y, CZ))
    for x in (-0.95, 0.95):
        part(f"band{x:+}{y:+}", bronze, lambda bm: box(bm, (0.12, 0.32, 0.34)), loc=(x, y, CZ - 0.03))
for x in (-1.0, 1.0):
    part(f"cross{x:+}", mat("wood_dark"), lambda bm: box(bm, (0.22, 1.1, 0.2)), loc=(x, 0, CZ + 0.04))
TOPZ = CZ + 0.28

# Torsion pivot: twisted rope bundles either side of the arm, bronze collars.
PX, PZ = 0.35, TOPZ + 0.12
part("bundle", mat("rope"), lambda bm: cyl(bm, 0.2, 1.0, M((0, 0, -0.5)), segs=6), loc=(PX, 0, PZ), rot=ROT_Y)
for y in (-0.5, 0.5):
    part(f"collar{y:+}", bronze, lambda bm: cyl(bm, 0.25, 0.12, M((0, 0, -0.06)), segs=6), loc=(PX, y, PZ), rot=ROT_Y)

# Front stop frame: two uprights and a padded crossbar.
FX = 0.95
for y in (-0.45, 0.45):
    part(f"upright{y:+}", mat("wood"), lambda bm: box(bm, (0.2, 0.2, 1.05)), loc=(FX, y, TOPZ))
part("stop", mat("wood_dark"), lambda bm: box(bm, (0.24, 1.15, 0.22)), loc=(FX, 0, TOPZ + 1.0))
part("pad", mat("linen"), lambda bm: box(bm, (0.3, 0.5, 0.3)), loc=(FX - 0.02, 0, TOPZ + 0.95))
part("stop_band", bronze, lambda bm: box(bm, (0.28, 1.2, 0.08)), loc=(FX, 0, TOPZ + 1.07))

# Throwing arm cocked back (up and to the left), cup and big stone at its tip.
ANG, L = math.radians(132), 1.85
tip = (PX + L * math.cos(ANG), 0, PZ + L * math.sin(ANG))
part("arm", mat("wood"), lambda bm: stick(bm, (PX + 0.15 * math.cos(ANG + math.pi), 0, PZ + 0.15 * math.sin(ANG + math.pi)), tip, 0.15, r2=0.12))
part("arm_band", bronze, lambda bm: stick(bm, (PX + 0.9 * math.cos(ANG), 0, PZ + 0.9 * math.sin(ANG)),
                                          (PX + 1.05 * math.cos(ANG), 0, PZ + 1.05 * math.sin(ANG)), 0.17))
up = Vector((math.cos(ANG + math.pi / 2), 0, math.sin(ANG + math.pi / 2)))   # cup opens away from the arm (up-right)
cup_c = Vector(tip) + up * 0.05
part("cup", bronze, lambda bm: cyl(bm, 0.34, 0.2, Matrix.Translation(cup_c) @ up.to_track_quat("Z", "Y").to_matrix().to_4x4(),
                                   r2=0.48, segs=7))
part("stone", mat("rock_light"), lambda bm: ball(bm, 0.5), loc=tuple(cup_c + up * 0.6))

# Spare stones front left.
for k, (x, y, r) in enumerate([(-1.05, -1.1, 0.27), (-0.6, -1.25, 0.24), (-0.85, -0.85, 0.22)]):
    part(f"spare{k}", mat("rock"), lambda bm, r=r: ball(bm, r), loc=(x, y, P + r * 0.8))

# Team-blue pennant on a pole, back right.
part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.08, 1.9), loc=(0.85, 1.15, P))
part("pennant", mat("team"), lambda bm: prism(bm, 0.5, 0.08, 0.85, M(rot=(0, math.pi / 2, 0))), loc=(0.9, 1.15, P + 1.65))

frames = lp.render("bronze", "tower", "catapult", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("bronze", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "catapult.png")
