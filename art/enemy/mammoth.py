"""Stone age boss `mammoth` (Mammut): massive woolly mammoth walking right. Domed head and shoulder hump,
sloping back, dark reddish-brown shag with a stepped fur skirt, huge curved cream tusks (the silhouette
cue), trunk curled forward, small ears, short tail, a hide blanket with red ochre marks and bone charms.
States: walk 6 (heavy diagonal-pair walk with body roll, head and trunk sway), idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part
from mathutils import Matrix, Vector

lp.setup()

FUR = mat("fur", 0x6E4026)          # code colour 0x7a4a2a, a bit darker for the boss
SHAG = mat("shag", 0x45261A)        # hanging skirt, tufts, hump
HEAD = mat("head", 0x4E2E1A)        # code head colour 0x5e3820, darker so the head separates
FOOT = mat("foot", 0x3A2618)
TUSK = mat("tusk", 0xF3EAD8)        # code tusk colour
HIDE = mat("hide")
OCHRE = mat("ochre", 0xB0402A)      # red ochre marks, no blue
BONE = mat("bone")
DARK = mat("dark")


def seg(bm, p, q, r1, r2, segs=6):
    """Tapered cylinder from p to q."""
    p, q = Vector(p), Vector(q)
    d = q - p
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    cyl(bm, r1, d.length, Matrix.Translation(p) @ rot, r2=r2, segs=segs)


def tube(bm, pts, r1, r2):
    """Chain of tapered segments with ball joints (tusks)."""
    n = len(pts) - 1
    for k in range(n):
        a, b = r1 + (r2 - r1) * k / n, r1 + (r2 - r1) * (k + 1) / n
        seg(bm, pts[k], pts[k + 1], a, b)
        if k:
            ball(bm, a * 1.02, M(pts[k]))


HIP = 1.55
LIFT = 0.5                          # body raised on longer legs: reads as a tall beast, not a tortoise
root = empty("root", rot=(0, 0, math.radians(-16)))  # turned a bit toward the camera: both tusks read
root.scale = (0.82, 0.82, 0.82)     # hit the boss pixel size; anchor and ground stay at the origin
body = empty("body", parent=root)

# trunk of the beast: long barrel, high hump over the shoulders, back slopes down to the rump
part("barrel", FUR, lambda bm: ball(bm, 1.0, M((-0.2, 0, 2.25), scale=(1.65, 0.72, 0.92)), segs=10), parent=body)
part("hump", FUR, lambda bm: (ball(bm, 1.0, M((0.45, 0, 2.75), scale=(0.9, 0.62, 0.65)), segs=8),
                              ball(bm, 1.0, M((-0.45, 0, 2.55), scale=(0.8, 0.55, 0.5)))), parent=body)
part("rump", FUR, lambda bm: ball(bm, 1.0, M((-1.25, 0, 2.05), scale=(0.65, 0.65, 0.8))), parent=body)

# stepped fur skirt: rows of downward tufts along the belly and flanks
def skirt(bm):
    for k, x in enumerate((-1.55, -1.1, -0.65, -0.2, 0.25, 0.7, 1.05)):
        for y in (-0.55, 0.55):
            h = 1.45 + 0.3 * (k % 2)
            cyl(bm, 0.42, h, M((x, y, 2.1), rot=(math.pi, 0, 0)), r2=0.04, segs=4)
        cyl(bm, 0.42, 0.8, M((x, 0, 1.6), rot=(math.pi, 0, 0)), r2=0.05, segs=4)
part("skirt", SHAG, skirt, parent=body)

# hide blanket over the back with red ochre stripes and a bone charm (camera side)
part("blanket", HIDE, lambda bm: ball(bm, 1.0, M((-0.35, 0, 2.3), scale=(0.62, 0.77, 0.98)), segs=10), parent=body)
part("ochre", OCHRE, lambda bm: [box(bm, (0.18, 0.08, 0.7), M((x, -0.74, 2.2), rot=(0, 0.35 * s, 0))) for x, s in ((-0.6, 1), (-0.35, -1), (-0.1, 1))], parent=body)
part("charm", BONE, lambda bm: (seg(bm, (-0.2, -0.78, 2.75), (-0.15, -0.82, 2.3), 0.09, 0.07, 5), ball(bm, 0.12, M((-0.15, -0.82, 2.25)))), parent=body)

# short tail with a dark tuft
tail = empty("tail", parent=body, loc=(-1.85, 0, 2.35))
part("tailstub", FUR, lambda bm: seg(bm, (0, 0, 0), (-0.25, 0, -0.55), 0.13, 0.09, 5), parent=tail)
part("tailtuft", SHAG, lambda bm: ball(bm, 0.17, M((-0.3, 0, -0.68), scale=(1, 1, 1.4))), parent=tail)

# head: high dome, forehead, small ears, tusks and the segmented trunk
neck = empty("neck", parent=body, loc=(1.3, 0, 3.05))
part("skull", HEAD, lambda bm: (ball(bm, 1.0, M((0.35, 0, 0.1), scale=(0.78, 0.66, 0.95)), segs=8),
                                ball(bm, 1.0, M((0.15, 0, 0.95), scale=(0.62, 0.55, 0.75)), segs=8),
                                ball(bm, 1.0, M((0.75, 0, -0.25), scale=(0.42, 0.45, 0.5)))), parent=neck)
part("cheeks", SHAG, lambda bm: [cyl(bm, 0.25, 0.55, M((0.3, y, -0.15), rot=(math.pi, 0.25, 0)), r2=0.03, segs=4) for y in (-0.42, 0.42)], parent=neck)
part("ears", SHAG, lambda bm: [ball(bm, 1.0, M((0.0, y, 0.35), scale=(0.24, 0.12, 0.3))) for y in (-0.62, 0.62)], parent=neck)
part("eyes", DARK, lambda bm: [ball(bm, 0.07, M((0.82, y, 0.22))) for y in (-0.4, 0.4)], parent=neck)
part("tusks", TUSK, lambda bm: [tube(bm, [(0.8, y * 0.32, -0.45), (1.1, y * 0.45, -1.1), (1.7, y * 0.55, -1.4),
                                          (2.25, y * 0.5, -1.05), (2.45, y * 0.35, -0.35)], 0.27, 0.11) for y in (-1, 1)], parent=neck)

TR = [(0.32, 0.26, 0.7), (0.26, 0.2, 0.6), (0.2, 0.15, 0.5), (0.15, 0.1, 0.4)]  # (r1, r2, length)
trunk = []
par, loc = neck, (1.0, 0, -0.45)
for k, (r1, r2, ln) in enumerate(TR):
    e = empty(f"trunk{k}", parent=par, loc=loc)
    part(f"trunkseg{k}", HEAD, lambda bm, a=r1, b=r2, l=ln: (cyl(bm, a, l, M((0, 0, 0), rot=(math.pi, 0, 0)), r2=b, segs=6),
                                                          ball(bm, b, M((0, 0, -l)))), parent=e)
    trunk.append(e)
    par, loc = e, (0, 0, -ln)

# legs: thick columns, pivot under the body, foot pads
LEG = LIFT + HIP + 0.25
legs = []
for k, (x, y) in enumerate(((0.75, -0.45), (0.75, 0.45), (-1.05, -0.45), (-1.05, 0.45))):
    leg = empty(f"leg{k}", parent=body, loc=(x, y, HIP + 0.25))
    part(f"limb{k}", FUR, lambda bm: (cyl(bm, 0.3, LEG, M((0, 0, -LEG)), r2=0.4, segs=6),
                                      cyl(bm, 0.43, 0.5, M((0, 0, -0.55)), r2=0.1, segs=5)), parent=leg)
    part(f"foot{k}", FOOT, lambda bm: cyl(bm, 0.35, 0.16, M((0.03, 0, -LEG)), segs=6), parent=leg)
    legs.append(leg)

# diagonal pairs: front-near + hind-far, then front-far + hind-near
PHASE = (0.0, math.pi, math.pi, 0.0)
CURL = (-0.9, -0.7, -0.8, -0.8)  # raised trunk: forward, then up, tip curling back (-y rot swings a segment toward +X)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for leg, p in zip(legs, PHASE):
            leg.rotation_euler = (0, 0.32 * math.sin(t + p), 0)
        body.location.z = LIFT + 0.06 * abs(math.cos(t))  # heavy rise over each planted pair
        body.rotation_euler = (0.04 * math.sin(t), 0, 0)  # side roll
        neck.rotation_euler = (0.05 * math.sin(t), 0.06 * math.sin(t + 1.0), 0)
        tail.rotation_euler = (0.3 * math.sin(t), 0, 0)
        for k, e in enumerate(trunk):
            e.rotation_euler = (0.08 * math.sin(t - k * 0.7), CURL[k] + 0.12 * math.sin(t - k * 0.7), 0)
    else:  # stunned: head lowered, trunk hanging limp, legs braced outward
        for leg, s in zip(legs, (0.2, 0.2, -0.2, -0.2)):
            leg.rotation_euler = (0.1 * (1 if leg.location.y > 0 else -1), -s, 0)
        body.location.z = LIFT - 0.12
        body.rotation_euler = (0.05, 0.04, 0)
        neck.rotation_euler = (0.15, 0.35, 0)
        tail.rotation_euler = (0, 0.25, 0)
        for k, e in enumerate(trunk):
            e.rotation_euler = (0.05, (-0.15, 0.05, 0.1, 0.1)[k], 0)


frames = lp.render("stone", "enemy", "mammoth", {"walk": 6, "idle": 1}, pose, radius=32)
lp.contact_sheet([("stone", frames, lp.unit_canvas(32)[1])], lp.PREVIEW / "enemy" / "mammoth.png")
