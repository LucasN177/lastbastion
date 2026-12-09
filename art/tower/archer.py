"""Last Bastion: tower `archer` (bronze age, Bogenschützen). Square mud-brick tower with a plaster rim and
timber rail; on top an archer in a team-blue tunic and bronze cap draws an oversized dark bow with a
bronze-tipped arrow pointing right. Clay quivers full of arrows, team-blue pennant at the back left."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part, prism
from mathutils import Matrix, Vector

lp.setup()
HALF, H = 1.3, 0.9             # tower half-size and height (top of the brick body)


def stick(bm, p0, p1, r, r2=None, segs=6):
    """Cylinder from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    m = Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cyl(bm, r, d.length, m, r2=r2, segs=segs)


# Mud-brick body: two tones of brick courses, slightly tapered, plaster rim on top.
for k in range(3):
    z0 = k * H / 3
    s = 2 * HALF - 0.08 * k
    part(f"course{k}", mat("terracotta" if k % 2 == 0 else "clay"), lambda bm, s=s: box(bm, (s, s, H / 3)), loc=(0, 0, z0))
part("rim", mat("plaster"), lambda bm: box(bm, (2 * HALF + 0.1, 2 * HALF + 0.1, 0.16)), loc=(0, 0, H))
TOP = H + 0.16
part("door", mat("dark"), lambda bm: box(bm, (0.5, 0.05, 0.62)), loc=(-0.55, -HALF + 0.06, 0))

# Timber rail around the back and sides (front stays open so the archer reads).
wd = mat("wood_dark")
for x, y in [(-1.15, 1.15), (1.15, 1.15), (-1.15, -0.4), (1.15, -0.4)]:
    part(f"rpost{x:+}{y:+}", wd, lambda bm: cyl(bm, 0.08, 0.5), loc=(x, y, TOP))
part("rail_back", mat("wood"), lambda bm: stick(bm, (-1.2, 0, 0), (1.2, 0, 0), 0.07), loc=(0, 1.15, TOP + 0.45))
for x in (-1.15, 1.15):
    part(f"rail{x:+}", mat("wood"), lambda bm: stick(bm, (0, -0.45, 0), (0, 1.2, 0), 0.07), loc=(x, 0, TOP + 0.45))

# Clay quivers with arrows: back right and front left.
for k, (x, y) in enumerate([(0.85, 0.75), (-0.95, -0.85)]):
    part(f"quiver{k}", mat("terracotta"), lambda bm: cyl(bm, 0.2, 0.55, r2=0.24, segs=7), loc=(x, y, TOP))
    for j, a in enumerate((-0.25, 0.0, 0.25)):
        part(f"arrow{k}_{j}", mat("rope"), lambda bm, a=a: stick(bm, (0, 0, 0), (math.sin(a) * 0.3, 0, 0.75), 0.045, segs=4),
             loc=(x + a * 0.2, y, TOP + 0.3))
        part(f"fletch{k}_{j}", mat("white"), lambda bm: box(bm, (0.12, 0.12, 0.14)),
             loc=(x + a * 0.2 + math.sin(a) * 0.3, y, TOP + 1.0))

# Archer: legs, team-blue tunic, skin head, bronze cap. Stands left of centre, facing +X.
AX, AY = -0.45, 0.0
part("legs", mat("skin_dark"), lambda bm: (box(bm, (0.16, 0.16, 0.5), M((0, -0.13, 0))), box(bm, (0.16, 0.16, 0.5), M((0, 0.13, 0)))),
     loc=(AX, AY, TOP))
part("tunic", mat("team"), lambda bm: cyl(bm, 0.36, 0.75, r2=0.24, segs=6), loc=(AX, AY, TOP + 0.35))
part("belt", mat("bronze_dark"), lambda bm: cyl(bm, 0.33, 0.08, segs=6), loc=(AX, AY, TOP + 0.55))
HZ = TOP + 1.33
part("head", mat("skin"), lambda bm: ball(bm, 0.27), loc=(AX + 0.03, AY, HZ))
part("cap", mat("bronze", metal=0.3, rough=0.5), lambda bm: (cyl(bm, 0.3, 0.12, segs=7), cyl(bm, 0.27, 0.25, M((0, 0, 0.12)), r2=0.04, segs=7)),
     loc=(AX + 0.03, AY, HZ + 0.06))
part("back_quiver", mat("leather"), lambda bm: stick(bm, (0, 0, 0), (-0.25, 0, 0.7), 0.12), loc=(AX - 0.2, AY + 0.25, TOP + 0.65))

# Big drawn bow in the XZ plane, belly towards +X, slightly in front of the archer.
BY, BZ = -0.3, TOP + 1.05       # bow plane y and grip height
R, SPAN = 1.5, math.radians(55)
CX = 0.75 - R                   # arc centre x: grip (belly) at x = 0.75
n = 8
pts = [(CX + R * math.cos(-SPAN + 2 * SPAN * i / n), 0, R * math.sin(-SPAN + 2 * SPAN * i / n)) for i in range(n + 1)]
# Recurved tips: flick the last points forward.
tip_lo = (pts[0][0] + 0.18, 0, pts[0][2] - 0.12)
tip_hi = (pts[-1][0] + 0.18, 0, pts[-1][2] + 0.12)


def bow(bm):
    for i in range(n):
        mid = abs(i + 0.5 - n / 2) / (n / 2)
        stick(bm, pts[i], pts[i + 1], 0.14 - 0.05 * mid)
    stick(bm, pts[0], tip_lo, 0.08, segs=5)
    stick(bm, pts[-1], tip_hi, 0.08, segs=5)


part("bow", mat("wood_dark"), bow, loc=(0, BY, BZ))
part("grip", mat("bronze_dark"), lambda bm: stick(bm, (0.75, 0, -0.18), (0.75, 0, 0.18), 0.16), loc=(0, BY, BZ))
NOCK = (AX + 0.25, 0, 0.05)     # string drawn back to the archer's cheek
part("string", mat("white"), lambda bm: (stick(bm, tip_lo, NOCK, 0.055, segs=4), stick(bm, tip_hi, NOCK, 0.055, segs=4)),
     loc=(0, BY, BZ))
part("arrow", mat("rope"), lambda bm: stick(bm, (NOCK[0] - 0.1, 0, NOCK[2]), (1.25, 0, NOCK[2]), 0.06, segs=5), loc=(0, BY, BZ))
part("arrowhead", mat("bronze", metal=0.3, rough=0.5), lambda bm: stick(bm, (1.2, 0, NOCK[2]), (1.65, 0, NOCK[2]), 0.17, r2=0, segs=4),
     loc=(0, BY, BZ))
part("fletching", mat("team_dark"), lambda bm: box(bm, (0.22, 0.06, 0.22), M((NOCK[0] + 0.05, 0, NOCK[2] - 0.11))), loc=(0, BY, BZ))

# Arms: front arm holds the grip, back arm draws to the nock.
part("arm_front", mat("skin"), lambda bm: stick(bm, (AX + 0.1, 0, TOP + 1.05), (0.68, 0, BZ), 0.09), loc=(0, BY + 0.1, 0))
part("arm_back", mat("skin"), lambda bm: stick(bm, (AX - 0.05, 0, TOP + 1.0), (NOCK[0] - 0.05, 0, BZ + NOCK[2]), 0.09), loc=(0, BY + 0.15, 0))

# Team-blue pennant on a pole, back left.
part("pole", wd, lambda bm: cyl(bm, 0.08, 1.75), loc=(-1.15, 1.15, TOP))
part("pennant", mat("team"), lambda bm: prism(bm, 0.5, 0.08, 0.85, M(rot=(0, math.pi / 2, 0))), loc=(-1.1, 1.15, TOP + 1.5))

frames = lp.render("bronze", "tower", "archer", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("bronze", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "archer.png")
