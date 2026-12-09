"""Damage-type icon pierce (Stich): a bone arrowhead on a short shaft stub, pointing up-right.
The blade has a centre ridge, so one half is lit and one dark. Shown at 22 game px in the build menu."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()
el = math.radians(lp.ICON_ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))   # screen up
V = Vector((0, -math.sin(el), math.cos(el)))  # toward the camera
X = Vector((1, 0, 0))
A = (X + U).normalized()   # arrow axis, screen up-right
P = (U - X).normalized()   # across the arrow
O = (X + U) * -0.04        # centring knob
S = 1.12                   # size knob


def at(a, p, d=0.0):
    return O + (A * a + P * p) * S + V * d


def blade(bm):
    tip, notch, mid = at(0.78, 0), at(-0.08, 0), at(0.22, 0, 0.13)
    back = at(0.22, 0, -0.13)
    vs = {k: bm.verts.new(v) for k, v in dict(tip=tip, notch=notch, mid=mid, back=back,
                                               l=at(-0.2, 0.33), r=at(-0.2, -0.33)).items()}
    for c in ("mid", "back"):
        for s in ("l", "r"):
            bm.faces.new((vs["tip"], vs[s], vs[c]))
            bm.faces.new((vs[s], vs["notch"], vs[c]))


def shaft(bm):
    m = Matrix((P, V, -A)).transposed().to_4x4()
    m.translation = at(-0.02, 0)
    cyl(bm, 0.09, 0.82 * S, m)


def binding(bm):
    m = Matrix((P, V, -A)).transposed().to_4x4()
    m.translation = at(-0.12, 0)
    cyl(bm, 0.14, 0.2, m)


part("shaft", mat("shaft", 0x9C8B6E), shaft)
part("binding", mat("binding", 0x5D3A1A), binding)
part("blade", mat("blade", 0xD7C9A8), blade)

frames = lp.render("stone", "icon", "pierce", {"idle": 1}, lambda s, i, n: None,
                   elevation=lp.ICON_ELEVATION, shadow=False)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "pierce.png")
