"""Last Bastion: tower `camp` (stone age, Kriegerlager). Conical hide tent of stitched hides on crossed poles,
dark entrance to the front, a blue round shield with two crossed clubs propped against the tent, a hide drum
and a team-blue banner on a tall pole: the troops (club warriors) come from here."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part, prism

lp.setup()
wood, dark, hide, fur = mat("wood"), mat("wood_dark"), mat("hide"), mat("fur")
TY, R, H = 0.25, 1.35, 2.5          # tent centre y, base radius, cone height
SEG = 8
TURN = math.pi / SEG                # flat face toward the camera (-Y)

# Tent: 8-sided cone, faces alternate hide / darker fur (stitched panels), a few stone pegs at the foot.
tent = part("tent", hide, lambda bm: cyl(bm, R, H, M(rot=(0, 0, TURN)), r2=0, segs=SEG), loc=(0, TY, 0))
tent.data.materials.append(fur)
for i, p in enumerate(sorted(tent.data.polygons, key=lambda p: math.atan2(p.center.y, p.center.x))):
    p.material_index = i % 2 if len(p.vertices) == 3 else 0
for i in range(SEG):
    a = 2 * math.pi * i / SEG + TURN + math.pi / SEG
    if math.sin(a) < -0.9:
        continue  # no peg in the doorway
    part(f"peg{i}", mat("rock"), lambda bm: ball(bm, 0.16), loc=((R + 0.05) * math.cos(a), TY + (R + 0.05) * math.sin(a), 0.08))

# Poles poking out of the top, splayed.
for i, a in enumerate((0.3, 2.2, 4.1)):
    part(f"tip{i}", dark, lambda bm: cyl(bm, 0.07, 0.75, segs=5),
         loc=(0, TY, H - 0.35), rot=(0.38 * math.cos(a), 0.38 * math.sin(a), 0))

# Entrance: dark triangle flat on the front face, tilted like the cone wall, with a hide flap folded open.
slope = math.atan(R * math.cos(TURN) / H)
fy = TY - R * math.cos(TURN)
part("door", mat("dark"), lambda bm: prism(bm, 0.95, 0.06, 1.35), loc=(0, fy - 0.03, 0), rot=(-slope, 0, 0))
part("flap", mat("bone"), lambda bm: prism(bm, 0.45, 0.06, 1.2), loc=(0.55, fy - 0.08, 0), rot=(-slope, 0, -0.5))

# Big blue round shield leaning on the tent front-left (faces the camera), two dark clubs crossed front-right.
part("shield", mat("team"), lambda bm: cyl(bm, 0.62, 0.12, segs=8), loc=(-1.0, -0.85, 0.68), rot=(1.0, 0, 0.3))
part("boss", mat("team_dark"), lambda bm: ball(bm, 0.15), loc=(-1.04, -0.97, 0.75))


def club(name, loc, tilt):
    def build(bm):
        cyl(bm, 0.11, 1.35, segs=5)
        ball(bm, 0.34, M((0, 0, 1.4), scale=(1, 1, 1.35)))
    part(name, dark, build, loc=loc, rot=(0.12, tilt, 0))


club("club_l", (0.35, -1.3, 0), 0.5)
club("club_r", (1.55, -1.3, 0), -0.5)

# Hide drum at the right side of the tent.
part("drum", wood, lambda bm: cyl(bm, 0.36, 0.55, segs=8), loc=(1.45, 0.1, 0))
part("drumskin", mat("bone"), lambda bm: cyl(bm, 0.4, 0.08, segs=8), loc=(1.45, 0.1, 0.55))

# Banner pole back left (its shadow stays on the canvas), big team-blue flag streaming to +X.
part("pole", dark, lambda bm: cyl(bm, 0.1, 2.7), loc=(-1.05, 0.95, 0))
part("pole_top", mat("bone"), lambda bm: cyl(bm, 0.16, 0.22, r2=0, segs=5), loc=(-1.05, 0.95, 2.7))
part("flag", mat("team"), lambda bm: box(bm, (0.95, 0.06, 0.62)), loc=(-0.55, 0.95, 1.98))

frames = lp.render("stone", "tower", "camp", {"idle": 1}, lambda s, i, n: None)
lp.contact_sheet([("stone", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "camp.png")
