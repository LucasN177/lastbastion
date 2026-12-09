"""UI icon star (earned level star): five chunky points, faceted with ridges rising from every point and
valley to a raised centre, coin gold. About 32 game px. starEmpty.py runs this file with EMPTY = True."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import mat, part
from mathutils import Matrix, Vector

EMPTY = globals().get("EMPTY", False)
lp.setup()

el = math.radians(lp.ICON_ELEVATION)
B = Matrix(((1, 0, 0, 0), (0, math.sin(el), -math.cos(el), 0), (0, math.cos(el), math.sin(el), 0), (0, 0, 0, 1)))  # columns: screen right, up, toward camera

R, RI, D = 0.92, 0.46, 0.34          # outer radius, inner radius (chunky points), ridge height (BU)
COLOR = 0x5C6470 if EMPTY else 0xF0B44C  # empty: cool slate; earned: tuned to read as coin #f0c674
dy = -R * (1 - math.cos(math.radians(36))) / 2  # centre the bounding box on the anchor


def build(bm):
    outline = [bm.verts.new(B @ Vector(((R if k % 2 == 0 else RI) * math.sin(k * math.pi / 5),
                                        (R if k % 2 == 0 else RI) * math.cos(k * math.pi / 5) + dy, 0)))
               for k in range(10)]
    apex = bm.verts.new(B @ Vector((0, dy, D)))
    back = bm.verts.new(B @ Vector((0, dy, -0.12)))
    for k in range(10):
        a, b = outline[k], outline[(k + 1) % 10]
        bm.faces.new((a, b, apex))
        bm.faces.new((b, a, back))


name = "starEmpty" if EMPTY else "star"
part(name + "_body", mat(name, COLOR, rough=0.5), build)
frames = lp.render("stone", "icon", name, {"idle": 1}, lambda s, i, n: None, shadow=False, elevation=lp.ICON_ELEVATION)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / f"{name}.png")
