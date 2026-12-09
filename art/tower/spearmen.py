"""Last Bastion: tower `spearmen` (bronze age, Speerkämpfer barracks). Low, wide mud-brick barracks with a
plaster parapet and a dark doorway facing the viewer; two round team-blue shields with bronze rims and bosses
hang on the front wall either side of the door. On the flat roof a timber rack holds four tall bronze-tipped
spears; a team-blue pennant flies at the back left."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, mat, part, prism
from mathutils import Matrix, Vector

lp.setup()
HX, HY, H = 1.7, 1.15, 0.95    # barracks half-width, half-depth, wall height


def stick(bm, p0, p1, r, r2=None, segs=6):
    """Cylinder from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    m = Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cyl(bm, r, d.length, m, r2=r2, segs=segs)


# Mud-brick body in two brick tones, plaster rim and parapet on top.
for k in range(3):
    s = 0.06 * k
    part(f"course{k}", mat("terracotta" if k % 2 == 0 else "clay"),
         lambda bm, s=s: box(bm, (2 * HX - s, 2 * HY - s, H / 3)), loc=(0, 0, k * H / 3))
part("rim", mat("clay"), lambda bm: box(bm, (2 * HX + 0.12, 2 * HY + 0.12, 0.14)), loc=(0, 0, H))
TOP = H + 0.14


def parapet(bm):
    t, h = 0.16, 0.22
    box(bm, (2 * HX + 0.12, t, h), M((0, HY - t / 2 + 0.06, 0)))          # back
    for sx in (-1, 1):
        box(bm, (t, 2 * HY + 0.12, h), M((sx * (HX - t / 2 + 0.06), 0, 0)))  # sides
    for x in (-1.2, -0.45, 0.45, 1.2):                                   # front merlons, low
        box(bm, (0.4, t, h), M((x, -HY + t / 2 - 0.06, 0)))


part("parapet", mat("plaster"), parapet, loc=(0, 0, TOP))

# Doorway: dark opening with a timber lintel.
part("door", mat("dark"), lambda bm: box(bm, (0.62, 0.06, 0.72)), loc=(0, -HY - 0.01, 0))
part("lintel", mat("wood_dark"), lambda bm: box(bm, (0.85, 0.12, 0.12)), loc=(0, -HY - 0.03, 0.72))

# Round shields on the front wall: team blue, bronze rim and boss. Disc axis along -Y.
for k, x in enumerate((-1.05, 1.05)):
    face = M((x, -HY - 0.02, 0.5), rot=(math.pi / 2, 0, 0))
    part(f"shield_rim{k}", mat("bronze", metal=0.3, rough=0.5), lambda bm, f=face: cyl(bm, 0.4, 0.08, f, segs=10))
    part(f"shield{k}", mat("team"), lambda bm, f=face: cyl(bm, 0.32, 0.12, f, segs=10))
    part(f"boss{k}", mat("bronze", metal=0.3, rough=0.5), lambda bm, f=face: cyl(bm, 0.1, 0.18, f, r2=0.05, segs=6))

# Spear rack on the roof: two posts, a crossbar, four tall spears leaning back slightly.
RY = 0.25
wd = mat("wood_dark")
for x in (-1.0, 1.0):
    part(f"rack_post{x:+}", wd, lambda bm: cyl(bm, 0.08, 0.55), loc=(x, RY, TOP))
part("rack_bar", mat("wood"), lambda bm: stick(bm, (-1.1, 0, 0), (1.1, 0, 0), 0.08), loc=(0, RY, TOP + 0.5))
for j, x in enumerate((-0.75, -0.25, 0.25, 0.75)):
    lean = 0.08 * (j - 1.5)
    top = (x + lean, RY + 0.05, TOP + 1.45 + 0.08 * (j % 2))
    part(f"spear{j}", mat("wood_dark"), lambda bm, x=x, top=top: stick(bm, (x, RY - 0.05, TOP), top, 0.06, segs=5))
    part(f"spearhead{j}", mat("bronze", metal=0.3, rough=0.5),
         lambda bm, top=top: stick(bm, top, (top[0], top[1], top[2] + 0.45), 0.17, r2=0, segs=4))

# Team-blue pennant on a pole, back left.
part("pole", wd, lambda bm: cyl(bm, 0.08, 1.9), loc=(-1.45, 0.9, TOP))
part("pennant", mat("team"), lambda bm: prism(bm, 0.5, 0.08, 0.85, M(rot=(0, math.pi / 2, 0))), loc=(-1.4, 0.9, TOP + 1.65))

frames = lp.render("bronze", "tower", "spearmen", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("bronze", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "spearmen.png")
