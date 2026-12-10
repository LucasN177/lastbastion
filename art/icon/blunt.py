"""Damage-type icon blunt (Wucht): one heavy angular boulder, stone grey with a lit top-left and a dark
bottom-right. Shown at 22 game px next to the build-menu label. Replaces the grey dot of IMPACT_COLORS.blunt."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import mat, part
from mathutils import Vector

lp.setup()
el = math.radians(lp.ICON_ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))  # screen up


def build(bm):
    rnd = random.Random(3)
    bmesh.ops.create_icosphere(bm, subdivisions=0, radius=0.62)
    for v in bm.verts:
        v.co *= rnd.uniform(0.88, 1.1)
        v.co.x *= 1.02


part("boulder", mat("boulder", 0xB0A898), build, loc=U * -0.02, rot=(0.35, 0.5, 0.2))

frames = lp.render("stone", "icon", "blunt", {"idle": 1}, lambda s, i, n: None,
                   elevation=lp.ICON_ELEVATION, shadow=False)
lp.contact_sheet([("stone", frames, lp.CANVAS["icon"][1])], lp.PREVIEW / "icon" / "blunt.png")
