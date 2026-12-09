"""Last Bastion: tower `crossbow` (middle ages, Armbrustturm). Square grey stone tower with block masonry
and battlements; on top a big mounted ballista-crossbow (dark wood stock, steel bow arms, thick bowstring)
loaded with a heavy iron-tipped bolt pointing right. Team-blue heraldic banner on the front, pennant at the back."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, mat, part, prism
from mathutils import Matrix, Vector

lp.setup()
HALF, H = 1.35, 1.0            # tower half-size and height of the masonry body


def stick(bm, p0, p1, r, r2=None, segs=6):
    """Cylinder from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    m = Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cyl(bm, r, d.length, m, r2=r2, segs=segs)


stone, sdark = mat("stone"), mat("stone_dark")

# Masonry body: courses of alternating tone, with staggered blocks sticking out a bit on the front face.
n = 3
for k in range(n):
    part(f"course{k}", stone if k % 2 == 0 else sdark, lambda bm: box(bm, (2 * HALF, 2 * HALF, H / n)), loc=(0, 0, k * H / n))
for k in range(n):
    for j, x in enumerate((-0.8, 0.1, 0.9) if k % 2 == 0 else (-0.35, 0.55)):
        part(f"block{k}_{j}", sdark if k % 2 == 0 else stone, lambda bm: box(bm, (0.5, 0.06, H / n - 0.08)),
             loc=(x, -HALF - 0.02, k * H / n + 0.04))
part("rim", sdark, lambda bm: box(bm, (2 * HALF + 0.12, 2 * HALF + 0.12, 0.14)), loc=(0, 0, H))
TOP = H + 0.14

# Battlements: merlons around the rim (corners plus one in the middle of each side).
for x in (-1, 0, 1):
    for y in (-1, 0, 1):
        if x == 0 and y == 0:
            continue
        part(f"merlon{x:+}{y:+}", stone, lambda bm: box(bm, (0.42, 0.42, 0.34)), loc=(x * (HALF - 0.15), y * (HALF - 0.15), TOP))

# Team-blue heraldic banner hanging on the front face, with an iron rod.
part("banner", mat("team"), lambda bm: (box(bm, (0.62, 0.06, 0.62), M((0, 0, 0.2))), prism(bm, 0.62, 0.06, 0.22, M((0, 0, 0.2), rot=(math.pi, 0, 0)))),
     loc=(-0.55, -HALF - 0.08, 0.32))
part("banner_rod", mat("iron"), lambda bm: stick(bm, (-0.4, 0, 0), (0.4, 0, 0), 0.05), loc=(-0.55, -HALF - 0.1, 0.86))
part("slit", mat("dark"), lambda bm: box(bm, (0.14, 0.05, 0.45)), loc=(0.6, -HALF - 0.04, 0.35))

# Ballista on a squat post, slightly raised so it sits above the front merlons.
Z = TOP + 0.75
part("mount", mat("wood_dark"), lambda bm: (cyl(bm, 0.28, 0.25, segs=6), cyl(bm, 0.14, Z - TOP - 0.25, M((0, 0, 0.25)))), loc=(0, 0, TOP))
part("stock", mat("wood_dark"), lambda bm: box(bm, (1.9, 0.34, 0.24)), loc=(-0.05, 0, Z - 0.12))
part("stock_band", mat("iron"), lambda bm: (box(bm, (0.12, 0.38, 0.28)), box(bm, (0.12, 0.38, 0.28), M((-1.2, 0, 0)))), loc=(0.55, 0, Z - 0.14))
part("winch", mat("iron"), lambda bm: stick(bm, (0, -0.32, 0), (0, 0.32, 0), 0.1), loc=(-0.85, 0, Z - 0.05))
# Bow arms: chunky steel, swept back from the front of the stock.
FX = 0.65
TIPS = [(0.2, s * 1.3, 0.12) for s in (-1, 1)]
part("arms", mat("iron", metal=0.3, rough=0.5),
     lambda bm: [stick(bm, (FX, 0, 0), t, 0.15, r2=0.09) for t in TIPS] + [cyl(bm, 0.18, 0.3, M((FX, 0, -0.15)))], loc=(0, 0, Z))
NOCK = (-0.45, 0, 0.05)
part("string", mat("rope"), lambda bm: [stick(bm, t, NOCK, 0.055, segs=4) for t in TIPS], loc=(0, 0, Z))
# Heavy bolt: thick wooden shaft, big iron head, team-dark fletching.
BZ = Z + 0.1
part("bolt", mat("wood"), lambda bm: stick(bm, (-0.55, 0, 0), (1.35, 0, 0), 0.08, segs=5), loc=(0, 0, BZ))
part("bolthead", mat("iron", metal=0.3, rough=0.5), lambda bm: stick(bm, (1.25, 0, 0), (1.9, 0, 0), 0.2, r2=0, segs=4), loc=(0, 0, BZ))
part("fletch", mat("white"), lambda bm: (box(bm, (0.3, 0.05, 0.2), M((-0.4, 0, 0.02))), box(bm, (0.3, 0.2, 0.05), M((-0.4, 0, 0.0)))),
     loc=(0, 0, BZ))

# Pennant at the back left.
part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.08, 1.45), loc=(-1.2, 1.2, TOP))
part("pennant", mat("team"), lambda bm: prism(bm, 0.5, 0.08, 0.85, M(rot=(0, math.pi / 2, 0))), loc=(-1.15, 1.2, TOP + 1.2))

frames = lp.render("medieval", "tower", "crossbow", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("medieval", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "crossbow.png")
