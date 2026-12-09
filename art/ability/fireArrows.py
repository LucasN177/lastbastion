"""Ability icon fireArrows (Brandpfeile, bronze age): three chunky arrows falling parallel from top-right to
bottom-left, each with a big burning head (orange flame teardrop, yellow core, bronze tip), a flame burst where
the lowest one lands. Replaces drawAbilityIcon 'fireArrows' in src/ui/draw.ts."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part
from mathutils import Matrix, Vector

lp.setup()

# Built in the camera-facing plane: screen right = +X, screen up = U, toward camera = V.
el = math.radians(lp.ELEVATION)
U = Vector((0, math.cos(el), math.sin(el)))
V = Vector((0, -math.sin(el), math.cos(el)))
OX, OY = -0.2, 0.0  # composition offset (centring knob)


def scr(sx, sy, d=0.0):
    return Vector((sx + OX, 0, 0)) + U * (sy + OY) + V * d


# flight direction (screen): down-left; local +Z of every arrow part points along it
DX, DY = -1.0, -0.8  # screen flight direction (knob: steeper/flatter)
A = (Vector((DX, 0, 0)) + U * DY).normalized()
SIDE = V.cross(A).normalized()
ROT = Matrix((SIDE, V, A)).transposed().to_4x4()  # columns: local X, Y, Z


def arrow(k, sx, sy, d=0.0):
    """Arrow with its tip at screen (sx, sy); parts stack backwards (up-right) along the shaft."""
    tip = scr(sx, sy, d)
    at = lambda back: tip - A * back  # point `back` units behind the tip
    part(f"shaft{k}", mat("shaft", 0xD9B97A), lambda bm: cyl(bm, 0.10, 1.45, segs=6), loc=at(1.8), rot=ROT.to_euler())
    for s in (-1, 1):  # chunky fletching, a flat fin either side
        part(f"fin{k}{s}", mat("fin", "red"),
             lambda bm, s=s: box(bm, (0.26, 0.06, 0.36), M(loc=(s * 0.17, 0, 0), rot=(0, s * 0.35, 0))),
             loc=at(1.8), rot=ROT.to_euler())
    # flame teardrop wrapping the head and trailing back along the shaft
    part(f"fire{k}", mat("fire", emit=1.0), lambda bm: ball(bm, 0.30, M(scale=(1, 0.8, 2.0))),
         loc=at(0.55), rot=ROT.to_euler())
    part(f"flame{k}", mat("flame", emit=1.6), lambda bm: ball(bm, 0.17, M(scale=(1, 1, 1.8))),
         loc=at(0.45) + V * 0.2, rot=ROT.to_euler())
    part(f"head{k}", mat("bronze"), lambda bm: cyl(bm, 0.17, 0.42, r2=0, segs=4), loc=at(0.42), rot=ROT.to_euler())


# three parallel arrows, staggered along the flight line
# tips on parallel lines 0.5 apart (perpendicular to the flight), slightly staggered
P = -Vector((-DY, DX)).normalized() * 0.72  # screen perpendicular step (up-left)
for k, (n, stag) in enumerate(((1, 0.15), (0, 0.0), (-1, -0.15))):
    arrow("abc"[k], -0.55 + P.x * n + DX * stag, -0.5 + P.y * n + DY * stag, 0.1 * k)

# landing burst under the lowest tip: flat orange puff with yellow tongues
part("burst", mat("fire", emit=1.0), lambda bm: ball(bm, 0.28, M(scale=(1.7, 1, 0.8))), loc=scr(-0.15, -1.1, 0.5))
for j, (sx, sy, s) in enumerate(((-0.5, -0.95, 0.12), (0.22, -1.0, 0.11))):
    part(f"tongue{j}", mat("flame", emit=1.6), lambda bm, s=s: ball(bm, s, M(scale=(1, 1, 1.6))), loc=scr(sx, sy, 0.75))

frames = lp.render("bronze", "ability", "fireArrows", {"idle": 1}, lambda s, i, n: None, shadow=False)
lp.contact_sheet([("bronze", frames, lp.CANVAS["ability"][1])], lp.PREVIEW / "ability" / "fireArrows.png")
