"""Bronze age boss `elephant` (Kriegselefant): huge armoured war elephant walking right. Smooth dark grey
bulk, big flapping ears, long trunk, short thick cream tusks with bronze caps, bronze head plate, a deep
red saddle blanket with gold trim and a wicker howdah on its back carrying two bronze-helmeted spearmen.
States: walk 6 (heavy diagonal-pair walk, body roll, trunk and ear sway, riders bob), idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part
from mathutils import Matrix, Vector

lp.setup()

HIDE = mat("hide", 0x6F6D6A)        # code colour 0x8a8a8a, darker for the boss
HEADC = mat("head", 0x7C7A76)       # head a touch lighter so it separates from the body
EARC = mat("ear", 0x55524F)
FOOT = mat("foot", 0x4A4845)
TUSK = mat("tusk", 0xF3EAD8)        # code tusk colour
RED = mat("red", 0x9C1A16)          # code blanket 0xb71c1c, deep red
GOLD = mat("gold", metal=0.4, rough=0.4)
BRONZE = mat("bronze", 0xCD7F32, metal=0.4, rough=0.4)
BRONZE_HI = mat("bronze_hi", 0xE0A050, metal=0.4, rough=0.35)
WICKER = mat("wicker", 0xB08A4A)    # PAL thatch
WICKER_DK = mat("wicker_dk", 0x7A5A2E)
SKIN = mat("skin")
WOOD = mat("wood_dark")
DARK = mat("dark")


def seg(bm, p, q, r1, r2, segs=6):
    """Tapered cylinder from p to q."""
    p, q = Vector(p), Vector(q)
    d = q - p
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    cyl(bm, r1, d.length, Matrix.Translation(p) @ rot, r2=r2, segs=segs)


HIP = 1.55
LIFT = 0.2
root = empty("root", rot=(0, 0, math.radians(-16)))  # turned a bit toward the camera: both tusks and riders read
root.scale = (0.86, 0.86, 0.86)
body = empty("body", parent=root)

# smooth grey bulk: barrel, high shoulders, round rump (no shag: clearly not the mammoth)
part("barrel", HIDE, lambda bm: ball(bm, 1.0, M((-0.2, 0, 2.3), scale=(1.65, 0.85, 1.0)), segs=10), parent=body)
part("shoulder", HIDE, lambda bm: ball(bm, 1.0, M((0.6, 0, 2.45), scale=(0.8, 0.72, 0.8)), segs=8), parent=body)
part("rump", HIDE, lambda bm: ball(bm, 1.0, M((-1.15, 0, 2.2), scale=(0.7, 0.7, 0.8)), segs=8), parent=body)

# deep red blanket draped over the back with a gold trim band and gold tassels along the hem
part("blanket", RED, lambda bm: ball(bm, 1.0, M((-0.3, 0, 2.4), scale=(1.15, 0.92, 0.95)), segs=10), parent=body)
part("trim", GOLD, lambda bm: (cyl(bm, 1.0, 0.14, M((-0.3, 0, 1.72), scale=(1.12, 0.9, 1)), segs=10),
                               *[ball(bm, 0.09, M((x, -0.9, 1.64))) for x in (-1.1, -0.65, -0.2, 0.25)]), parent=body)

# wicker howdah on top: basket box with dark rim, corner posts and a small canopy-free rail
how = empty("howdah", parent=body, loc=(-0.35, 0, 3.2))
part("basket", WICKER, lambda bm: box(bm, (1.15, 1.05, 0.6), M((0, 0, 0))), parent=how)
part("rim", WICKER_DK, lambda bm: (box(bm, (1.25, 1.15, 0.14), M((0, 0, 0.56))),
                                   box(bm, (1.25, 1.15, 0.12), M((0, 0, 0.0))),
                                   *[box(bm, (0.08, 0.06, 0.6), M((x, -0.55, 0.05))) for x in (-0.3, 0.0, 0.3)]), parent=how)

# two riders: skin face, bronze helmet with a red crest, spear held upright-forward
riders, spears = [], []
for k, (x, y) in enumerate(((0.28, -0.25), (-0.3, 0.25))):
    r = empty(f"rider{k}", parent=how, loc=(x, y, 0.6))
    part(f"torso{k}", BRONZE, lambda bm: cyl(bm, 0.26, 0.5, M((0, 0, 0)), r2=0.3, segs=6), parent=r)
    part(f"face{k}", SKIN, lambda bm: ball(bm, 0.28, M((0.05, 0, 0.75))), parent=r)
    part(f"helm{k}", BRONZE_HI, lambda bm: (ball(bm, 0.34, M((-0.01, 0, 0.88), scale=(1.05, 1.05, 0.9))),
                                            box(bm, (0.2, 0.5, 0.08), M((-0.25, 0, 0.7)))), parent=r)
    part(f"crest{k}", RED, lambda bm: box(bm, (0.5, 0.12, 0.22), M((-0.04, 0, 1.12))), parent=r)
    part(f"arm{k}", SKIN, lambda bm: seg(bm, (0, -0.1, 0.45), (0.3, -0.18, 0.35), 0.1, 0.1, 5), parent=r)
    sp = empty(f"spear{k}", parent=r, loc=(0.32, -0.2, 0.35), rot=(0, math.radians(20), 0))
    part(f"shaft{k}", WOOD, lambda bm: cyl(bm, 0.07, 2.0, M((0, 0, -0.5)), segs=5), parent=sp)
    part(f"tip{k}", BRONZE_HI, lambda bm: cyl(bm, 0.12, 0.4, M((0, 0, 1.5)), r2=0.0, segs=4), parent=sp)
    riders.append(r)
    spears.append(sp)

# short tail with a dark tuft
tail = empty("tail", parent=body, loc=(-1.8, 0, 2.4))
part("tailstub", HIDE, lambda bm: seg(bm, (0, 0, 0), (-0.2, 0, -0.75), 0.1, 0.06, 5), parent=tail)
part("tailtuft", DARK, lambda bm: ball(bm, 0.12, M((-0.22, 0, -0.85), scale=(1, 1, 1.5))), parent=tail)

# head: big domed skull, bronze head plate, small eyes, ears, short thick tusks with bronze caps
neck = empty("neck", parent=body, loc=(1.25, 0, 2.75))
part("skull", HEADC, lambda bm: (ball(bm, 1.0, M((0.35, 0, 0.1), scale=(0.72, 0.66, 0.85)), segs=8),
                                 ball(bm, 1.0, M((0.75, 0, -0.3), scale=(0.42, 0.45, 0.48)))), parent=neck)
part("plate", BRONZE, lambda bm: (box(bm, (0.16, 0.85, 0.8), M((1.0, 0, -0.1), rot=(0, -0.45, 0))),
                                  cyl(bm, 0.2, 0.16, M((1.12, 0, 0.32), rot=(0, math.pi / 2, 0)), r2=0.0, segs=6)), parent=neck)
part("plate_hi", BRONZE_HI, lambda bm: ball(bm, 0.15, M((1.2, 0, 0.12))), parent=neck)
part("eyes", DARK, lambda bm: [ball(bm, 0.07, M((0.78, y, 0.12))) for y in (-0.45, 0.45)], parent=neck)
part("tusks", TUSK, lambda bm: [seg(bm, (0.8, y * 0.32, -0.5), (1.55, y * 0.45, -0.85), 0.21, 0.14) for y in (-1, 1)], parent=neck)
part("caps", BRONZE_HI, lambda bm: [seg(bm, (1.5, y * 0.44, -0.83), (1.82, y * 0.48, -0.92), 0.16, 0.0) for y in (-1, 1)], parent=neck)

ears = []
for k, y in enumerate((-1, 1)):
    e = empty(f"earpiv{k}", parent=neck, loc=(0.05, y * 0.6, 0.25))
    part(f"ear{k}", EARC, lambda bm, s=y: ball(bm, 1.0, M((-0.3, s * 0.3, -0.25), scale=(0.8, 0.1, 1.0)), segs=8), parent=e)
    ears.append(e)

TR = [(0.3, 0.25, 0.55), (0.25, 0.2, 0.5), (0.2, 0.15, 0.45), (0.15, 0.11, 0.4), (0.11, 0.09, 0.3)]  # (r1, r2, length)
trunk = []
par, loc = neck, (1.0, 0, -0.5)
for k, (r1, r2, ln) in enumerate(TR):
    e = empty(f"trunk{k}", parent=par, loc=loc)
    part(f"trunkseg{k}", HEADC, lambda bm, a=r1, b=r2, l=ln: (cyl(bm, a, l, M((0, 0, 0), rot=(math.pi, 0, 0)), r2=b, segs=6),
                                                           ball(bm, b, M((0, 0, -l)))), parent=e)
    trunk.append(e)
    par, loc = e, (0, 0, -ln)

# legs: thick smooth columns with bronze anklets and pale toenail pads
LEG = LIFT + HIP + 0.25
legs = []
for k, (x, y) in enumerate(((0.75, -0.45), (0.75, 0.45), (-1.05, -0.45), (-1.05, 0.45))):
    leg = empty(f"leg{k}", parent=body, loc=(x, y, HIP + 0.25))
    part(f"limb{k}", HIDE, lambda bm: cyl(bm, 0.36, LEG, M((0, 0, -LEG)), r2=0.42, segs=6), parent=leg)
    part(f"foot{k}", FOOT, lambda bm: cyl(bm, 0.4, 0.2, M((0.03, 0, -LEG)), segs=6), parent=leg)
    part(f"anklet{k}", BRONZE, lambda bm: cyl(bm, 0.4, 0.12, M((0, 0, -LEG + 0.35)), segs=6), parent=leg)
    legs.append(leg)

PHASE = (0.0, math.pi, math.pi, 0.0)  # diagonal pairs: front-near + hind-far, then front-far + hind-near
SWING = (0.1, -0.05, -0.1, -0.2, -0.3)  # trunk: hangs down, tip curls forward (-y swings toward +X)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for leg, p in zip(legs, PHASE):
            leg.rotation_euler = (0, 0.3 * math.sin(t + p), 0)
        body.location.z = LIFT + 0.06 * abs(math.cos(t))
        body.rotation_euler = (0.05 * math.sin(t), 0, 0)
        neck.rotation_euler = (0.05 * math.sin(t), 0.05 * math.sin(t + 1.0), 0)
        tail.rotation_euler = (0.3 * math.sin(t), 0, 0)
        for k, e in enumerate(trunk):
            e.rotation_euler = (0.12 * math.sin(t - k * 0.8), SWING[k] + 0.07 * math.sin(t - k * 0.8), 0)
        for k, e in enumerate(ears):
            e.rotation_euler = (0, 0, (1 if k == 0 else -1) * (0.35 + 0.25 * math.sin(t + k * math.pi)))  # flap outward
        for k, r in enumerate(riders):
            r.location.z = 0.6 + 0.05 * math.sin(2 * t + k)
            r.rotation_euler = (0, 0.06 * math.sin(t + k), 0)
    else:  # stunned: head lowered, trunk hanging limp, ears drooped, legs braced, riders slumped
        for leg, s in zip(legs, (0.2, 0.2, -0.2, -0.2)):
            leg.rotation_euler = (0.1 * (1 if leg.location.y > 0 else -1), -s, 0)
        body.location.z = LIFT - 0.12
        body.rotation_euler = (0.06, 0.05, 0)
        neck.rotation_euler = (0.12, 0.35, 0)
        tail.rotation_euler = (0, 0.2, 0)
        for k, e in enumerate(trunk):
            e.rotation_euler = (0.05, (0.25, 0.1, 0.05, 0.0, 0.0)[k], 0)
        for k, e in enumerate(ears):
            e.rotation_euler = ((-1 if k == 0 else 1) * 0.2, 0, 0)
        for k, r in enumerate(riders):
            r.location.z = 0.55
            r.rotation_euler = (0.2 * (1 if k else -1), 0.35, 0)


frames = lp.render("bronze", "enemy", "elephant", {"walk": 6, "idle": 1}, pose, radius=34)
lp.contact_sheet([("bronze", frames, lp.unit_canvas(34)[1])], lp.PREVIEW / "enemy" / "elephant.png")
