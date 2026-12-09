"""Rally-point flag on the map (replaces drawRallyFlag): a wooden pole with a team-blue pennant, folded once
so it reads as cloth, standing in a small stone pile. 3/4 camera like map objects, anchor = foot point."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import M, ball, cyl, mat, part

lp.setup()

POLE = 2.1  # BU; about 1.5 BU on screen at 45 deg


def pennant(bm):
    top, bot, tip = POLE - 0.08, POLE - 0.82, POLE - 0.42
    pts = [(0.06, 0, top), (0.06, 0, bot), (0.52, -0.14, bot + 0.1), (0.52, -0.14, top - 0.03), (1.02, 0, tip)]
    v = [bm.verts.new(p) for p in pts]
    f = [bm.faces.new((v[0], v[1], v[2], v[3])), bm.faces.new((v[3], v[2], v[4]))]
    bmesh.ops.solidify(bm, geom=f, thickness=0.07)


part("stones", mat("rock"), lambda bm: (ball(bm, 0.22, M((-0.12, 0.02, 0.08), scale=(1.3, 1, 0.7))),
                                        ball(bm, 0.17, M((0.16, -0.06, 0.06), (0, 0, 0.6), (1.2, 1, 0.7)))))
part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.075, POLE, segs=6))
part("knob", mat("bone"), lambda bm: ball(bm, 0.12, M((0, 0, POLE + 0.04))))
part("pennant", mat("team"), pennant)

frames = lp.render("stone", "icon", "rally", {"idle": 1}, lambda s, i, n: None, kind="deco")
lp.contact_sheet([("stone", frames, lp.CANVAS["deco"][1])], lp.PREVIEW / "icon" / "rally.png")
