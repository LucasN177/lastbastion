"""Last Bastion: tower `slingshot` (stone age). Wooden Y-fork with a leather sling on a rock mound,
pile of throwing stones, team-blue rag on the fork."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part, prism
from mathutils import Vector

lp.setup()

# Rock mound: low flat base plus a ring of boulders.
part("mound", mat("rock"), lambda bm: cyl(bm, 1.45, 0.22, segs=8))
boulders = [(0.95, 0.05, 0.4), (0.6, -1.05, 0.4), (-0.6, -1.05, 0.45), (-1.2, 0.05, 0.4), (-0.6, 1.0, 0.38), (0.65, 1.0, 0.4)]
for i, (x, y, r) in enumerate(boulders):
    part(f"boulder{i}", mat("rock"),
         lambda bm, r=r: ball(bm, r, M(scale=(1.1, 1.0, 0.7))), loc=(x, y, 0.22), rot=(0, 0, i))

# Y-fork: trunk and two arms in the X-Z plane (faces the camera).
wood = mat("wood")
part("trunk", wood, lambda bm: cyl(bm, 0.26, 1.4, r2=0.22), loc=(0, 0.1, 0.1))
tips = []
for s in (-1, 1):
    a = 0.5 * s
    part(f"arm{s}", wood, lambda bm: cyl(bm, 0.21, 1.6, r2=0.15), loc=(0, 0.1, 1.4), rot=(0, a, 0))
    tips.append((1.6 * math.sin(a), 0.1, 1.4 + 1.6 * math.cos(a)))
part("lash", mat("rope"), lambda bm: cyl(bm, 0.3, 0.32, segs=8), loc=(0, 0.1, 1.25))

# Sling band between the tips, sagging to a pouch pulled toward the camera with a stone in it.
(lx, _, tz), (rx, _, _) = tips
pouch = (0, -0.7, tz - 0.45)
leather = mat("hide")
for (x, _, z) in tips:
    dx, dy, dz = pouch[0] - x, pouch[1] - 0.1, pouch[2] - z
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    rot = Vector((dx, dy, dz)).to_track_quat("Z", "Y").to_euler()
    part(f"band{x:+.1f}", mat("rope"), lambda bm, L=L: box(bm, (0.14, 0.14, L)), loc=(x, 0.1, z), rot=rot)
part("pouch", leather, lambda bm: box(bm, (0.62, 0.24, 0.42), M((0, 0, -0.21))), loc=pouch)
part("shot", mat("rock"), lambda bm: ball(bm, 0.26), loc=(pouch[0], pouch[1] - 0.14, pouch[2] - 0.05))

# Team-blue rag tied below the right tip, hanging in front of the arm, fluttering to +X.
part("rag", mat("team"), lambda bm: prism(bm, 0.6, 0.08, 0.6, M(rot=(0, 1.9, 0))),
     loc=(rx - 0.2, -0.2, tz - 0.5))

# Pile of round throwing stones, front right.
for i, (x, y, z, r) in enumerate([(0.75, -0.75, 0.42, 0.26), (0.98, -0.4, 0.42, 0.24), (0.88, -0.55, 0.8, 0.24), (0.45, -1.05, 0.38, 0.22)]):
    part(f"stone{i}", mat("bone"), lambda bm, r=r: ball(bm, r), loc=(x, y, z))

frames = lp.render("stone", "tower", "slingshot", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("stone", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "slingshot.png")
