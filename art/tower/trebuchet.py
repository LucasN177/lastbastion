"""Last Bastion: tower `trebuchet` (medieval, Tribok). Octagonal stone platform carrying a timber base
frame with two tall A-frames. Between them a long throwing arm pivots on an iron axle, cocked: long end
down at the back (left) with a rope sling and a round boulder, short end up front (right) with a big
iron-banded counterweight box full of stones (key silhouette). Spare boulders front right, team-blue
pennant atop the back A-frame."""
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


def beam(bm, p0, p1, w):
    """Square timber from p0 to p1."""
    stick(bm, p0, p1, w, segs=4)


ROT_Y = (math.pi / 2, 0, 0)
iron = mat("iron", metal=0.4, rough=0.5)

# Stone platform: two octagonal steps.
part("plinth", mat("stone_dark"), lambda bm: cyl(bm, 1.85, 0.16, segs=8), rot=(0, 0, math.pi / 8))
part("plinth_top", mat("stone"), lambda bm: cyl(bm, 1.7, 0.1, segs=8), loc=(0, 0, 0.16), rot=(0, 0, math.pi / 8))
P = 0.26

# Base frame: two long rails, cross beams.
FY = 0.5
for y in (-FY, FY):
    part(f"rail{y:+}", mat("wood_dark"), lambda bm: box(bm, (2.5, 0.24, 0.22)), loc=(0.1, y, P))
for x in (-1.0, 0.0, 1.1):
    part(f"cross{x:+}", mat("wood"), lambda bm: box(bm, (0.22, 1.25, 0.18)), loc=(x, 0, P + 0.22))
B = P + 0.22

# A-frames: two legs and a brace per side, apex carries the axle.
AX, AZ = 0.1, 2.45
for y in (-FY, FY):
    part(f"legs{y:+}", mat("wood"), lambda bm, y=y: (beam(bm, (-0.75, y, B), (AX, y, AZ + 0.1), 0.13),
                                                   beam(bm, (1.05, y, B), (AX, y, AZ + 0.1), 0.13),
                                                   beam(bm, (-0.5, y, 1.05), (0.75, y, 1.05), 0.09)))
    part(f"cap{y:+}", iron, lambda bm, y=y: box(bm, (0.3, 0.3, 0.22)), loc=(AX, y, AZ - 0.12))
part("axle", iron, lambda bm: cyl(bm, 0.1, 1.4, M((0, 0, -0.7)), segs=6), loc=(AX, 0, AZ), rot=ROT_Y)

# Throwing arm: long end down-left, short end up-right.
ANG = math.radians(222)            # direction of the long end
LONG, SHORT = 2.3, 0.85
d = Vector((math.cos(ANG), 0, math.sin(ANG)))
piv = Vector((AX, 0, AZ))
tip, butt = piv + d * LONG, piv - d * SHORT
part("arm", mat("wood"), lambda bm: stick(bm, butt, tip, 0.15, r2=0.1))
for t in (-0.45, 0.55, 1.3):
    part(f"arm_band{t}", iron, lambda bm, t=t: stick(bm, piv + d * (t - 0.06), piv + d * (t + 0.06), 0.18))

# Counterweight box hanging from the short end: iron bands, stones heaped on top.
CW = 0.92
ctop = butt.z - 0.12
part("hanger", iron, lambda bm: (beam(bm, butt, (butt.x, -0.2, ctop), 0.05), beam(bm, butt, (butt.x, 0.2, ctop), 0.05)))
part("cw_box", mat("wood"), lambda bm: box(bm, (CW, CW, 0.7)), loc=(butt.x, 0, ctop - 0.7))
for z in (0.04, 0.56):
    part(f"cw_band{z}", iron, lambda bm: box(bm, (CW + 0.06, CW + 0.06, 0.1)), loc=(butt.x, 0, ctop - 0.7 + z))
part("cw_strap", iron, lambda bm: box(bm, (0.12, CW + 0.07, 0.72)), loc=(butt.x, 0, ctop - 0.71))
for k, (dx, dy, r) in enumerate([(-0.18, -0.18, 0.22), (0.2, -0.08, 0.2), (0.0, 0.2, 0.21), (-0.2, 0.15, 0.18)]):
    part(f"cw_stone{k}", mat("rock"), lambda bm, r=r: ball(bm, r), loc=(butt.x + dx, dy, ctop - 0.02))

# Sling from the arm tip down to the boulder resting in the trough on the base frame.
stone_c = Vector((-1.25, 0, B + 0.33))
part("sling", mat("rope"), lambda bm: stick(bm, tip, stone_c + Vector((0.1, 0, 0.2)), 0.06, segs=5))
part("pouch", mat("leather"), lambda bm: cyl(bm, 0.3, 0.14, segs=7), loc=(stone_c.x, 0, stone_c.z - 0.3))
part("boulder", mat("rock_light"), lambda bm: ball(bm, 0.42), loc=tuple(stone_c))

# Spare boulders front right.
for k, (x, y, r) in enumerate([(0.75, -1.15, 0.28), (1.2, -0.85, 0.25), (1.05, -1.3, 0.23), (0.98, -1.08, 0.2)]):
    part(f"spare{k}", mat("rock"), lambda bm, r=r: ball(bm, r), loc=(x, y, P + r * 0.8 + (0.18 if k == 3 else 0)))

# Team-blue pennant on a short pole atop the back A-frame.
part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.07, 0.95), loc=(AX, FY, AZ + 0.1))
part("pennant", mat("team"), lambda bm: prism(bm, 0.45, 0.08, 0.8, M(rot=(0, math.pi / 2, 0))), loc=(AX + 0.05, FY, AZ + 0.82))

frames = lp.render("medieval", "tower", "trebuchet", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("medieval", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "trebuchet.png")
