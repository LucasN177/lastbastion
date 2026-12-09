"""UI icon coin: thick faceted gold coin, face tilted a little up-left toward the camera so the darker rim
shows at the bottom right, chamfered face edge and a raised centre boss in the rim colour. About 26 game px.
Replaces the flat circle of CoinLabel (src/ui/widgets.ts)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import cyl, mat, part
from mathutils import Euler, Matrix

lp.setup()

# camera-facing frame: local x = screen right, y = screen up, z = toward the camera
el = math.radians(lp.ICON_ELEVATION)
B = Matrix(((1, 0, 0, 0), (0, math.sin(el), -math.cos(el), 0), (0, math.cos(el), math.sin(el), 0), (0, 0, 0, 1)))  # columns: screen right, up, toward camera
TILT = B @ Euler((math.radians(-20), math.radians(-12), 0)).to_matrix().to_4x4()  # face turns up-left: rim shows bottom right

R, T, SEGS = 0.74, 0.3, 12          # radius, thickness (BU), facets
FACE, EDGE = 0xD2A048, 0xB8862B      # face darker than coin #f0c674: it faces the sun and renders lighter
z0 = Matrix.Translation((0, 0, -T / 2))

part("coin_rim", mat("coin_rim", EDGE, metal=0.35, rough=0.4), lambda bm: cyl(bm, R, T - 0.07, TILT @ z0, segs=SEGS))
part("coin_face", mat("coin_face", FACE, metal=0.35, rough=0.4),
     lambda bm: cyl(bm, R, 0.07, TILT @ Matrix.Translation((0, 0, T / 2 - 0.07)), r2=R * 0.8, segs=SEGS))
# raised centre boss: a coin, not a biscuit
part("coin_mark", mat("coin_mark", EDGE, metal=0.35, rough=0.4),
     lambda bm: cyl(bm, R * 0.46, 0.06, TILT @ Matrix.Translation((0, 0, T / 2)), r2=R * 0.38, segs=SEGS))

frames = lp.render("stone", "icon", "coin", {"idle": 1}, lambda s, i, n: None, shadow=False, elevation=lp.ICON_ELEVATION)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "coin.png")
