"""Last Bastion: tower `spear` (stone age, Speerwerfer). Lookout deck of lashed logs on short stilts,
an upright rack of long spears with big grey stone points, team-blue pennant on a pole."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, mat, part, prism

lp.setup()
wood, dark, rope = mat("wood"), mat("wood_dark"), mat("rope")
HALF, DECK = 1.38, 0.62          # deck half-size, top of the stilts

# Stilts and two cross-beams under the deck.
for x in (-1.12, 1.12):
    for y in (-1.08, 1.08):
        part(f"stilt{x:+}{y:+}", dark, lambda bm: cyl(bm, 0.18, DECK + 0.1), loc=(x, y, 0))
for x in (-1.12, 1.12):
    part(f"beam{x:+}", dark, lambda bm: cyl(bm, 0.16, 2 * HALF - 0.2), loc=(x, -HALF + 0.1, DECK),
         rot=(-math.pi / 2, 0, 0))

# Deck: logs along X, alternating tones so the lashed-log look survives at 1x.
n = 8
for i in range(n):
    y = -HALF + 0.2 + i * (2 * HALF - 0.4) / (n - 1)
    part(f"log{i}", wood if i % 2 else mat("bark"), lambda bm: cyl(bm, 0.2, 2 * HALF, segs=6),
         loc=(-HALF, y, DECK + 0.2), rot=(0, math.pi / 2, 0))
TOP = DECK + 0.4
for x in (-0.98, 0.98):  # rope lashings across the logs
    part(f"lash{x:+}", rope, lambda bm: box(bm, (0.18, 2 * HALF - 0.1, 0.1)), loc=(x, 0, TOP - 0.05))

# Spear rack at the back: two posts and a crossbar, spears fanned upright, big stone points.
RY = 0.3
for x in (-0.95, 0.95):
    part(f"post{x:+}", dark, lambda bm: cyl(bm, 0.14, 1.1), loc=(x, RY, TOP))
part("bar", dark, lambda bm: cyl(bm, 0.12, 2.2), loc=(-1.1, RY - 0.12, TOP + 0.9), rot=(0, math.pi / 2, 0))


def spear(name, loc, rot, L=1.8):
    def build(bm):
        cyl(bm, 0.09, L, segs=5)
        cyl(bm, 0.24, 0.55, M((0, 0, L)), r2=0, segs=4)          # stone point
        cyl(bm, 0.24, 0.16, M((0, 0, L), rot=(math.pi, 0, 0)), r2=0.1, segs=4)
    s = part(name, rope, build, loc=loc, rot=rot)
    s.data.materials.append(mat("rock_light"))
    for p in s.data.polygons:  # faces of the point (above the shaft top) get stone grey
        p.material_index = 1 if p.center.z > L - 0.2 else 0
    s.data.polygons.foreach_set("use_smooth", [False] * len(s.data.polygons))
    return s


for i, x in enumerate((-0.6, -0.2, 0.2, 0.6)):
    spear(f"spear{i}", (x * 0.8, RY - 0.25, TOP), (0, x * 0.25, 0))

# Pennant pole, back left, team-blue flag streaming to +X.
part("pole", dark, lambda bm: cyl(bm, 0.1, 1.85), loc=(-1.22, 0.85, TOP))
part("pennant", mat("team"), lambda bm: prism(bm, 0.55, 0.08, 0.75, M(rot=(0, math.pi / 2, 0))),
     loc=(-1.17, 0.85, TOP + 1.55))

frames = lp.render("stone", "tower", "spear", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("stone", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "spear.png")
