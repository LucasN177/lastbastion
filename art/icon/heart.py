"""UI icon heart (bastion HP): chunky low-poly heart, outline -> inner ring -> raised centre, so the
top-left facets catch the light. About 30 x 27 game px. Replaces the code heart of GameScene createHud."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import mat, part
from mathutils import Matrix, Vector

lp.setup()

el = math.radians(lp.ICON_ELEVATION)
B = Matrix(((1, 0, 0, 0), (0, math.sin(el), -math.cos(el), 0), (0, math.cos(el), math.sin(el), 0), (0, 0, 0, 1)))  # columns: screen right, up, toward camera

W, N = 1.62, 16                      # model width (BU, +2 px outline each side = ~30 game px), outline points
COLOR = 0xFF6E66                     # tuned so the main facets read as hp #e57373
ts = [2 * math.pi * k / N for k in range(N)]
pts = [(16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) for t in ts]
s = W / 32
cy = (max(p[1] for p in pts) + min(p[1] for p in pts)) / 2
pts = [(x * s, (y - cy) * s) for x, y in pts]
C = (0, 0.08)                        # facet centre, a bit above the middle (the lobes carry the mass)


def build(bm):
    v = lambda x, y, z: bm.verts.new(B @ Vector((x, y, z)))
    outer = [v(x, y, 0) for x, y in pts]
    inner = [v(C[0] + (x - C[0]) * 0.55, C[1] + (y - C[1]) * 0.55, 0.26) for x, y in pts]
    apex, back = v(*C, 0.36), v(*C, -0.12)
    for k in range(N):
        j = (k + 1) % N
        bm.faces.new((outer[k], outer[j], inner[j]))
        bm.faces.new((outer[k], inner[j], inner[k]))
        bm.faces.new((inner[k], inner[j], apex))
        bm.faces.new((outer[j], outer[k], back))


part("heart_body", mat("heart", COLOR, rough=0.5), build)
frames = lp.render("stone", "icon", "heart", {"idle": 1}, lambda s, i, n: None, shadow=False, elevation=lp.ICON_ELEVATION)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "heart.png")
