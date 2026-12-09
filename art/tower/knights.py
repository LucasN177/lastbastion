"""Last Bastion: tower `knights` (middle ages, Ritterhalle). Low, wide grey stone hall with battlements and a
raised gatehouse in front: arched wooden door with iron bands facing the viewer. A big team-blue banner with a
white cross flies from a tall pole; a team-blue heater shield with crossed lances leans beside the door."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()
W, D, H = 3.5, 2.0, 0.95       # hall width, depth, masonry height
GW, GD, GH = 1.5, 0.5, 1.7    # gatehouse width, how far it sticks out in front, height
FY = -D / 2 - GD               # front face of the gatehouse


def stick(bm, p0, p1, r, r2=None, segs=6):
    """Cylinder from p0 to p1."""
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    m = Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    cyl(bm, r, d.length, m, r2=r2, segs=segs)


def slab(bm, pts, m=Matrix(), t=0.08):
    """Flat polygon (x, z points) in the XZ plane, t thick along Y."""
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-t / 2, t / 2) for x, z in pts]
    n = len(pts)
    bm.faces.new(vs[:n][::-1])
    bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))


stone, sdark = mat("stone"), mat("stone_dark")

# Hall: masonry courses of alternating tone, a few proud blocks on the front face.
n = 3
for k in range(n):
    part(f"course{k}", stone if k % 2 == 0 else sdark, lambda bm: box(bm, (W, D, H / n)), loc=(0, 0, k * H / n))
for k in range(n):
    for j, x in enumerate((-1.45, -1.0, 1.0, 1.45) if k % 2 == 0 else (-1.25, 1.25)):
        part(f"block{k}_{j}", sdark if k % 2 == 0 else stone, lambda bm: box(bm, (0.36, 0.06, H / n - 0.08)),
             loc=(x, -D / 2 - 0.02, k * H / n + 0.04))
part("rim", sdark, lambda bm: box(bm, (W + 0.12, D + 0.12, 0.12)), loc=(0, 0, H))
TOP = H + 0.12
for i, x in enumerate((-1.55, -0.95, 0.95, 1.55)):
    for y in (-1, 1):
        part(f"merlon{i}{y}", stone, lambda bm: box(bm, (0.36, 0.36, 0.3)), loc=(x, y * (D / 2 - 0.12), TOP))
for i, y in enumerate((-0.3, 0.35)):
    for x in (-1, 1):
        part(f"merlon_s{i}{x}", stone, lambda bm: box(bm, (0.36, 0.36, 0.3)), loc=(x * (W / 2 - 0.12), y, TOP))
part("roof", mat("slate"), lambda bm: box(bm, (W - 0.5, D - 0.5, 0.04)), loc=(0, 0, TOP))

# Gatehouse: taller block in front centre with its own battlements.
part("gate_body", stone, lambda bm: box(bm, (GW, D / 2 + GD, GH)), loc=(0, FY + (D / 2 + GD) / 2, 0))
part("gate_band", sdark, lambda bm: box(bm, (GW + 0.08, D / 2 + GD + 0.08, 0.12)), loc=(0, FY + (D / 2 + GD) / 2, GH))
for x in (-0.55, 0, 0.55):
    part(f"gmerlon{x}", stone, lambda bm: box(bm, (0.34, 0.34, 0.32)), loc=(x, FY + 0.15, GH + 0.12))
for x in (-0.55, 0.55):
    part(f"gmerlon_b{x}", stone, lambda bm: box(bm, (0.34, 0.34, 0.32)), loc=(x, FY + 0.65, GH + 0.12))

# Arched door: dark stone frame, wooden leaves, iron bands and ring.
DH, DR = 0.62, 0.4  # straight part height, arch radius
part("door_frame", sdark, lambda bm: (box(bm, (2 * DR + 0.2, 0.08, DH)),
                                      cyl(bm, DR + 0.1, 0.08, M((0, 0.04, DH), (math.pi / 2, 0, 0)), segs=10)), loc=(0, FY - 0.02, 0))
part("door", mat("wood"), lambda bm: (box(bm, (2 * DR, 0.08, DH)),
                                      cyl(bm, DR, 0.08, M((0, 0.04, DH), (math.pi / 2, 0, 0)), segs=10)), loc=(0, FY - 0.08, 0))
part("door_seam", mat("wood_dark"), lambda bm: box(bm, (0.05, 0.04, DH + DR - 0.04)), loc=(0, FY - 0.13, 0))
part("door_bands", mat("iron"), lambda bm: [box(bm, (2 * DR, 0.05, 0.09), M((0, 0, z))) for z in (0.15, 0.5)], loc=(0, FY - 0.14, 0))

# Team-blue banner hanging above the door, with a white cross.
part("banner_rod", mat("iron"), lambda bm: stick(bm, (-0.42, 0, 0), (0.42, 0, 0), 0.05), loc=(0, FY - 0.08, GH - 0.06))
BW, BH = 0.66, 0.34
part("door_banner", mat("team"), lambda bm: slab(bm, [(-BW / 2, 0), (BW / 2, 0), (BW / 2, -BH), (0, -BH - 0.14), (-BW / 2, -BH)],
                                                 M((0, 0, GH - 0.06)), 0.06), loc=(0, FY - 0.07, 0))

# Big flag on a tall pole at the back left: team blue with a white cross.
PX, PY, PZ = -1.4, 0.6, TOP
POLE = 1.6
part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.08, POLE), loc=(PX, PY, PZ))
part("finial", mat("gold"), lambda bm: lp.ball(bm, 0.12), loc=(PX, PY, PZ + POLE + 0.05))
FL, FH = 1.0, 0.72
part("flag", mat("team"), lambda bm: slab(bm, [(0, 0), (FL, 0), (FL - 0.18, -FH / 2), (FL, -FH), (0, -FH)], t=0.07),
     loc=(PX + 0.06, PY - 0.06, PZ + POLE - 0.08), rot=(0, 0, -0.25))
part("flag_cross", mat("white"), lambda bm: (box(bm, (0.13, 0.1, FH - 0.16), M((0.38, 0, -FH + 0.08))),
                                             box(bm, (FL - 0.3, 0.1, 0.13), M((0.42, 0, -FH / 2 - 0.065)))),
     loc=(PX + 0.06, PY - 0.06, PZ + POLE - 0.08), rot=(0, 0, -0.25))

# Beside the door (left): team-blue heater shield with a white cross, two crossed lances behind it.
SX, SY = -0.98, -D / 2 - 0.22
for s in (-1, 1):
    part(f"lance{s}", mat("wood"), lambda bm, s=s: stick(bm, (-s * 0.45, 0, 0), (s * 0.3, 0.12, 1.75), 0.075, segs=5), loc=(SX, SY + 0.08, 0))
    part(f"lance_tip{s}", mat("steel", metal=0.3, rough=0.5), lambda bm, s=s: stick(bm, (s * 0.3, 0.12, 1.75), (s * 0.36, 0.13, 2.05), 0.12, r2=0, segs=4),
         loc=(SX, SY + 0.08, 0))
    part(f"lance_pennon{s}", mat("team"), lambda bm, s=s: slab(bm, [(0, 0), (s * 0.32, -0.09), (0, -0.18)], t=0.05),
         loc=(SX + s * 0.28, SY + 0.2, 1.68))
SW, SH = 0.7, 0.85
shield = [(-SW / 2, 0), (SW / 2, 0), (SW / 2, -0.38), (0.2, -0.7), (0, -SH), (-0.2, -0.7), (-SW / 2, -0.38)]
part("shield", mat("team"), lambda bm: slab(bm, shield, t=0.1), loc=(SX, SY - 0.05, 1.12), rot=(-0.15, 0, 0))
part("shield_rim", mat("steel", metal=0.3, rough=0.5), lambda bm: box(bm, (SW + 0.06, 0.12, 0.08), M((0, 0, -0.02))),
     loc=(SX, SY - 0.05, 1.12), rot=(-0.15, 0, 0))
part("shield_cross", mat("white"), lambda bm: (box(bm, (0.12, 0.06, 0.62), M((0, 0, -0.72))),
                                               box(bm, (0.48, 0.06, 0.12), M((0, 0, -0.36)))),
     loc=(SX, SY - 0.11, 1.12), rot=(-0.15, 0, 0))

# Right of the door: a small arrow slit.
part("slit", mat("dark"), lambda bm: box(bm, (0.12, 0.05, 0.4)), loc=(1.25, -D / 2 - 0.04, 0.35))

frames = lp.render("medieval", "tower", "knights", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("medieval", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "knights.png")
