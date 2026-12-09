"""Medieval boss `siegeTower` (Belagerungsturm): a tall, tapering three-storey timber tower with dark
plank bands and X-bracing, wet hides draped over front and side, an iron-banded drawbridge folded up
at the top front, a crenellated fighting platform with helmeted heads and a red-and-ochre banner,
rolling right on six big solid wheels. States: walk 4 (wheels turn 22.5 deg per frame = 1/4 of the
90-deg board symmetry, tower rocks, banner flutters), idle 1 (stunned: stopped, leaning back)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part
from mathutils import Vector

lp.setup()

TIMBER = mat("timber", 0x84603F)     # code colour 0x795548, a bit warmer so beams and hides contrast
BEAM = mat("beam", 0x4A2F15)         # plank lines of the code graphic
HIDE = mat("hide", 0x3B2418)         # wet hides: darker brown patches
MERLON = mat("merlon", 0x5D4037)     # crenellations of the code graphic
WHEEL = mat("wheel", 0x4A3220)
IRON = mat("iron")
RED = mat("red")
OCHRE = mat("ochre", 0xC8902A)
HELM = mat("helm", "steel")
POLE = mat("pole", "wood_dark")

Y = (math.pi / 2, 0, 0)    # +Z cylinder -> -Y (wheel axis)


def frustum(bm, w, d, h, w2, d2, m):
    """Tapering box: base w x d at z=0, top w2 x d2 at z=h (centred)."""
    vs = [bm.verts.new(m @ Vector((sx * a / 2, sy * b / 2, z)))
          for z, a, b in ((0, w, d), (h, w2, d2)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm.faces.new(vs[3::-1])
    bm.faces.new(vs[4:])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vs[i], vs[j], vs[4 + j], vs[4 + i]))


def flag(bm, m, length, height, tail):
    """Swallow-tail banner flat in XZ, hanging from the local origin along +X / -Z."""
    pts = [(0, 0), (length, 0), (length - tail, -height / 2), (length, -height), (0, -height)]
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-0.05, 0.05) for x, z in pts]
    n = len(pts)
    bm.faces.new(vs[:n][::-1])
    bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))


root = empty("root", rot=(0, 0, math.radians(-20)))   # turned toward the camera: front and side show
root.scale = (0.95, 0.95, 0.95)

# ---------------------------------------------------------------- chassis + wheels
R = 0.72            # wheel radius = axle height
WX = (-1.4, 0.05, 1.5)
part("chassis", BEAM, lambda bm: box(bm, (4.4, 2.0, 0.34), M((0.05, 0, R - 0.1))), parent=root)
wheels = []
for k, (x, y) in enumerate((x, y) for x in WX for y in (-1.12, 1.12)):
    w = empty(f"wheel{k}", parent=root, loc=(x, y, R))
    part(f"disc{k}", WHEEL, lambda bm: cyl(bm, R, 0.26, M((0, 0.13, 0), rot=Y), segs=8), parent=w)
    # two crossed boards + hub on the outer face: 90-deg symmetric, so 4 x 22.5 deg loops
    s = -1 if y < 0 else 1
    part(f"board{k}", BEAM, lambda bm: (box(bm, (2 * R - 0.12, 0.06, 0.14), M((0, s * 0.13, -0.07))),
                                        box(bm, (0.14, 0.06, 2 * R - 0.12), M((0, s * 0.13, -(R - 0.06))))), parent=w)
    part(f"hub{k}", IRON, lambda bm: cyl(bm, 0.14, 0.12, M((0, s * 0.1, 0), rot=(-s * math.pi / 2, 0, 0)), segs=6), parent=w)
    wheels.append(w)

# ---------------------------------------------------------------- tower (pivots on the chassis for the rocking)
BASE = R + 0.22
tower = empty("tower", parent=root, loc=(0, 0, BASE))
# storeys: (bottom width, depth, height, top width, top depth)
ST = [(3.7, 2.0, 1.85, 3.45, 1.85), (3.45, 1.85, 1.75, 3.2, 1.7), (3.2, 1.7, 1.65, 2.95, 1.55)]
z = 0.0
levels = []
for k, (w, d, h, w2, d2) in enumerate(ST):
    levels.append((z, w, d, h, w2, d2))
    part(f"storey{k}", TIMBER, lambda bm, w=w, d=d, h=h, w2=w2, d2=d2, z=z: frustum(bm, w, d, h, w2, d2, M((0, 0, z))),
         parent=tower)
    z += h
TOP = z


def bands(bm):
    for z0, w, d, h, w2, d2 in levels:  # dark beam ring at the base of each storey + one plank line mid-storey
        for f, t in ((0.0, 0.2), (0.5, 0.12)):
            ww, dd = w + (w2 - w) * f + 0.08, d + (d2 - d) * f + 0.08
            box(bm, (ww, dd, t), M((0, 0, z0 + h * f)))
    box(bm, (ST[-1][3] + 0.1, ST[-1][4] + 0.1, 0.22), M((0, 0, TOP - 0.1)))
    for z0, w, d, h, w2, d2 in levels:  # corner posts
        for sx in (-1, 1):
            for sy in (-1, 1):
                a = Vector((sx * w / 2, sy * d / 2, z0))
                b = Vector((sx * w2 / 2, sy * d2 / 2, z0 + h))
                c = (a + b) / 2
                box(bm, (0.18, 0.18, h), M((c.x, c.y, z0), rot=(sy * math.atan2(d - d2, 2 * h), -sx * math.atan2(w - w2, 2 * h), 0)))


part("bands", BEAM, bands, parent=tower)


def bracing(bm):
    """X-bracing on the camera side (-Y) of each storey, left of the hides."""
    for z0, w, d, h, w2, d2 in levels:
        y = -(d + d2) / 4 - 0.07
        cx, bw = -w / 4 + 0.05, w / 2 - 0.2
        L = math.hypot(bw, h - 0.25)
        ang = math.atan2(bw, h - 0.25)
        for s in (-1, 1):
            box(bm, (0.16, 0.08, L), M((cx - s * bw / 2, y, z0 + 0.12), rot=(0, s * ang, 0)))


part("bracing", BEAM, bracing, parent=tower)


def hides(bm):
    """Wet hides draped over the front (+X) and the right half of the camera side (-Y)."""
    for k, (z0, w, d, h, w2, d2) in enumerate(levels):
        xf = (w + w2) / 4 + 0.06
        drop = (0.2, 0.45, 0.3)[k]
        box(bm, (0.08, d * 0.8, h - 0.35 - drop), M((xf, 0.1, z0 + 0.25 + drop), rot=(0, -math.atan2(w - w2, 2 * h), 0)))
        yf = -(d + d2) / 4 - 0.06
        box(bm, (w * 0.42, 0.08, h - 0.3 - drop * 0.6), M((w * 0.22, yf, z0 + 0.2 + drop * 0.6), rot=(math.atan2(d - d2, 2 * h), 0, 0)))


part("hides", HIDE, hides, parent=tower)

# ---------------------------------------------------------------- top: platform, merlons, drawbridge, banner
tw, td = ST[-1][3] + 0.1, ST[-1][4] + 0.1


def merlons(bm):
    box(bm, (tw, td, 0.18), M((0, 0, TOP)))
    for x in (-tw / 2 + 0.25, 0, tw / 2 - 0.25):       # front row (camera side) and back row
        for y in (-td / 2 + 0.15, td / 2 - 0.15):
            box(bm, (0.55, 0.3, 0.6), M((x, y, TOP + 0.15)))
    for y in (0,):                                     # rear end
        box(bm, (0.3, 0.55, 0.6), M((-tw / 2 + 0.15, y, TOP + 0.15)))


part("merlons", MERLON, merlons, parent=tower)

# drawbridge: folded up against the top front, hinged at its foot (can drop forward when stunned)
bridge = empty("bridge", parent=tower, loc=(ST[-1][3] / 2 + 0.12, 0, levels[-1][0] + 0.25))
BH = TOP + 1.0 - bridge.location.z
part("ramp", mat("wood"), lambda bm: box(bm, (0.18, 1.45, BH), M((0.08, 0, 0))), parent=bridge)
part("ramp_bands", IRON, lambda bm: [box(bm, (0.24, 1.52, 0.2), M((0.08, 0, z * BH))) for z in (0.12, 0.5, 0.88)], parent=bridge)
part("chains", IRON, lambda bm: [box(bm, (0.5, 0.1, 0.1), M((-0.15, y, BH - 0.1), rot=(0, 0.6, 0))) for y in (-0.7, 0.7)], parent=bridge)

# helmeted heads behind the merlons
for k, (x, y) in enumerate(((-0.55, -0.15), (0.55, 0.2))):
    part(f"head{k}", HELM, lambda bm, x=x, y=y: (ball(bm, 0.24, M((x, y, TOP + 0.65))),
                                                 cyl(bm, 0.3, 0.06, M((x, y, TOP + 0.56)), segs=7)), parent=tower)

# banner on a pole at the rear of the platform
PX = -tw / 2 + 0.45
part("bpole", POLE, lambda bm: cyl(bm, 0.09, 2.4, M((PX, 0.3, TOP)), segs=5), parent=tower)
part("finial", OCHRE, lambda bm: ball(bm, 0.13, M((PX, 0.3, TOP + 2.45))), parent=tower)
banner = empty("banner", parent=tower, loc=(PX + 0.05, 0.3, TOP + 2.35))
part("bcloth", RED, lambda bm: flag(bm, M(), 1.8, 1.25, 0.4), parent=banner)
part("bstripe", OCHRE, lambda bm: box(bm, (1.25, 0.14, 0.34), M((0.65, 0, -0.8))), parent=banner)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for w in wheels:
            w.rotation_euler = (0, i * math.radians(22.5), 0)
        tower.rotation_euler = (0, math.radians(1.6) * math.sin(t), 0)   # tall tower rocks over the bumps
        tower.location.z = BASE + 0.03 * abs(math.sin(t))
        banner.rotation_euler = (0, math.radians(6) * math.sin(t + 1), math.radians(14) * math.sin(t * 2))
        bridge.rotation_euler = (0, 0, 0)
    else:  # stunned: stopped, leaning back, banner hanging
        for w in wheels:
            w.rotation_euler = (0, 0, 0)
        tower.rotation_euler = (0, math.radians(-5), 0)
        tower.location.z = BASE
        banner.rotation_euler = (0, math.radians(35), 0)
        bridge.rotation_euler = (0, math.radians(-8), 0)


frames = lp.render("medieval", "enemy", "siegeTower", {"walk": 4, "idle": 1}, pose, radius=38)
lp.contact_sheet([("medieval", frames, lp.unit_canvas(38)[1])], lp.PREVIEW / "enemy" / "siegeTower.png")
