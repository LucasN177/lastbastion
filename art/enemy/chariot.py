"""Bronze age fast enemy `chariot` (Streitwagen): one chunky brown horse at full gallop pulling a light
wicker car on two big 6-spoke wheels; the driver wears a bronze helmet with a red-brown crest, holds the
reins and a spear. States: walk 4 (gallop, wheels turn 15 deg per frame = 1/4 spoke step), idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

HORSE = mat("horse", 0x7A4A28)
MANE = mat("mane", 0x3A2414)
HOOF = mat("hoof", 0x2A1E14)
CAR = mat("car", 0x8D6236)          # code colour of the chariot body
WICKER = mat("wicker", 0xB08A4A)
WHEEL = mat("wheel", 0x4A3220)      # dark wheel, close to the code colour 0x3a2a1c but readable
BRONZE = mat("bronze")
SKIN = mat("skin")
LINEN = mat("linen")
CREST = mat("crest", 0x8A3A22)
WOOD = mat("wood")
REIN = mat("rein", 0x5D3A1A)

X = (0, math.pi / 2, 0)    # +Z cylinder -> +X
Y = (math.pi / 2, 0, 0)    # +Z cylinder -> -Y
root = empty("root", rot=(0, 0, math.radians(-12)))   # turned a bit toward the camera
root.scale = (0.88, 0.88, 0.88)

# ---------------------------------------------------------------- horse (front, x > 0)
HIP = 0.84
hx = 0.68
horse = empty("horse", parent=root, loc=(hx, 0, HIP))
part("barrel", HORSE, lambda bm: (ball(bm, 0.5, M((0, 0, 0.05), scale=(1.3, 0.62, 0.62))),
                                  ball(bm, 0.36, M((0.38, 0, 0.1), scale=(1.0, 0.95, 1.05))),
                                  ball(bm, 0.34, M((-0.4, 0, 0.08), scale=(1.0, 0.95, 1.0)))), parent=horse)
part("harness", BRONZE, lambda bm: cyl(bm, 0.3, 0.1, M((0.28, 0, 0.08), rot=X, scale=(1.05, 1.05, 1)), segs=6), parent=horse)
neck = empty("neck", parent=horse, loc=(0.52, 0, 0.2))
part("neckm", HORSE, lambda bm: cyl(bm, 0.22, 0.72, M((0, 0, 0), rot=(0, 0.28, 0), scale=(1.1, 0.8, 1)), r2=0.16, segs=6), parent=neck)
part("mane", MANE, lambda bm: box(bm, (0.16, 0.1, 0.74), M((-0.15, 0, 0.04), rot=(0, 0.28, 0))), parent=neck)
head = empty("head", parent=neck, loc=(0.22, 0, 0.7))
part("skull", HORSE, lambda bm: (ball(bm, 0.22, M((0, 0, 0))),
                                 cyl(bm, 0.16, 0.48, M((0.05, 0, 0.02), rot=(0, 2.0, 0)), r2=0.12, segs=6)), parent=head)
part("ears", MANE, lambda bm: [cyl(bm, 0.07, 0.24, M((-0.06, y, 0.14), rot=(-1.5 * y, -0.3, 0)), r2=0, segs=4)
                               for y in (-0.07, 0.07)], parent=head)
part("plume", CREST, lambda bm: cyl(bm, 0.08, 0.22, M((-0.02, 0, 0.14), rot=(0, -0.3, 0)), r2=0.12, segs=5), parent=head)
tail = empty("tail", parent=horse, loc=(-0.6, 0, 0.18))
part("tailm", MANE, lambda bm: cyl(bm, 0.1, 0.42, M((0, 0, 0), rot=(0, -2.1, 0)), r2=0.05, segs=5), parent=tail)

L = HIP - 0.06
legs = []
for k, (x, y) in enumerate(((0.38, -0.16), (0.38, 0.16), (-0.4, -0.16), (-0.4, 0.16))):
    leg = empty(f"leg{k}", parent=horse, loc=(x, y, -0.02))
    part(f"limb{k}", HORSE, lambda bm: cyl(bm, 0.1, L, M((0, 0, -L)), r2=0.13, segs=6), parent=leg)
    part(f"hoof{k}", HOOF, lambda bm: cyl(bm, 0.09, 0.1, M((0.01, 0, -L - 0.02)), segs=6), parent=leg)
    legs.append(leg)
PHASE = (0.0, 0.6, math.pi, math.pi + 0.6)

# ---------------------------------------------------------------- car (behind, x < 0)
cx = -0.88
AX = 0.56          # axle height = wheel radius
car = empty("car", parent=root, loc=(cx, 0, AX))
part("floor", WICKER, lambda bm: box(bm, (0.72, 0.84, 0.1), M((0.02, 0, -0.02))), parent=car)
part("front", CAR, lambda bm: (box(bm, (0.12, 0.8, 0.5), M((0.34, 0, 0.06))),
                                  box(bm, (0.6, 0.1, 0.34), M((0.06, -0.4, 0.06), rot=(0, -0.25, 0))),
                                  box(bm, (0.6, 0.1, 0.34), M((0.06, 0.4, 0.06), rot=(0, -0.25, 0)))), parent=car)
part("rail", BRONZE, lambda bm: box(bm, (0.16, 0.86, 0.08), M((0.36, 0, 0.56))), parent=car)
part("pole", WOOD, lambda bm: cyl(bm, 0.06, 1.15, M((0.35, 0, 0.0), rot=(0, 1.38, 0)), segs=5), parent=car)
part("axle", WOOD, lambda bm: cyl(bm, 0.06, 1.14, M((0, 0.57, 0), rot=Y), segs=5), parent=car)

R = 0.56
wheels = []
for k, y in enumerate((-0.52, 0.52)):
    w = empty(f"wheel{k}", parent=car, loc=(0, y, 0))
    def build(bm):
        n = 12
        for j in range(n):  # rim: 12 chunky segments
            a = j / n * math.tau
            box(bm, (2 * R * math.sin(math.pi / n) + 0.04, 0.1, 0.11),
                M(rot=(0, a, 0)) @ M((0, 0, R - 0.055)))
        for j in range(6):  # spokes: 0.1 BU = 1.6 game px
            a = j / 6 * math.tau
            box(bm, (0.1, 0.07, R - 0.05), M((0, 0, 0), rot=(0, a, 0)))
    part(f"rim{k}", WHEEL, build, parent=w)
    part(f"hub{k}", BRONZE, lambda bm: cyl(bm, 0.12, 0.2, M((0, 0.1, 0), rot=Y), segs=6), parent=w)
    wheels.append(w)

# ---------------------------------------------------------------- driver (stands in the car)
drv = empty("driver", parent=car, loc=(-0.02, 0, 0.04))
drv.scale = (1.15, 1.15, 1.15)
part("legs", LINEN, lambda bm: cyl(bm, 0.22, 0.52, M((0, 0, 0)), r2=0.26, segs=6), parent=drv)
torso = empty("torso", parent=drv, loc=(0, 0, 0.5))
part("chest", LINEN, lambda bm: cyl(bm, 0.25, 0.5, M((0, 0, 0), scale=(0.9, 1, 1)), r2=0.3, segs=6), parent=torso)
dhead = empty("dhead", parent=torso, loc=(0.04, 0, 0.72))
part("face", SKIN, lambda bm: ball(bm, 0.23, M((0.02, 0, -0.02))), parent=dhead)
part("helmet", BRONZE, lambda bm: (cyl(bm, 0.28, 0.24, M((0, 0, -0.02)), r2=0.18, segs=7),
                                   box(bm, (0.08, 0.3, 0.2), M((-0.22, 0, -0.16)))), parent=dhead)
part("crest", CREST, lambda bm: (box(bm, (0.4, 0.09, 0.18), M((-0.04, 0, 0.2))),
                                 box(bm, (0.16, 0.1, 0.34), M((-0.3, 0, 0.06), rot=(0, 0.3, 0)))), parent=dhead)
# near arm holds the reins forward, far arm holds the spear upright
rarm = empty("rarm", parent=torso, loc=(0, -0.32, 0.42), rot=(0, math.radians(-70), 0))
part("rlimb", SKIN, lambda bm: (cyl(bm, 0.09, 0.5, M((0, 0, -0.5)), r2=0.1, segs=6), ball(bm, 0.11, M((0, 0, -0.52)))), parent=rarm)
part("reins", REIN, lambda bm: cyl(bm, 0.045, 1.55, M((0.02, 0.12, -0.52), rot=(0.05, math.radians(-75), 0)), segs=4), parent=rarm)
sarm = empty("sarm", parent=torso, loc=(0, 0.32, 0.42), rot=(0, math.radians(-35), 0))
part("slimb", SKIN, lambda bm: (cyl(bm, 0.09, 0.45, M((0, 0, -0.45)), r2=0.1, segs=6), ball(bm, 0.11, M((0, 0, -0.47)))), parent=sarm)
spear = empty("spear", parent=sarm, loc=(0, 0, -0.47))
part("shaft", WOOD, lambda bm: cyl(bm, 0.06, 1.7, M((0, 0, -0.45)), segs=5), parent=spear)
part("tip", BRONZE, lambda bm: cyl(bm, 0.12, 0.34, M((0, 0, 1.25)), r2=0, segs=4), parent=spear)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for leg, p in zip(legs, PHASE):
            leg.rotation_euler = (0, 0.6 * math.sin(t + p), 0)
        horse.location.z = HIP + 0.05 * math.sin(t + 0.3)
        horse.rotation_euler = (0, 0.08 * math.sin(t), 0)
        neck.rotation_euler = (0, -0.1 * math.sin(t), 0)
        head.rotation_euler = (0, 0, 0)
        tail.rotation_euler = (0, 0.15 * math.cos(t), 0)
        for w in wheels:
            w.rotation_euler = (0, i * math.radians(15), 0)  # 4 x 15 deg = one 60 deg spoke step: loops
        car.location.z = AX + 0.025 * abs(math.sin(t))     # light bounce on the bumpy ground
        drv.rotation_euler = (0, 0.05 * math.sin(t), 0)
        spear.rotation_euler = (0, math.radians(30), 0)
        dhead.rotation_euler = (0, 0, 0)
    else:  # stunned: horse stopped, legs braced, head hanging; driver slumped, spear tipping back
        for leg, s in zip(legs, (-0.3, -0.25, 0.3, 0.25)):
            leg.rotation_euler = (0, s, 0)
        horse.location.z = HIP - 0.06
        horse.rotation_euler = (0, 0.05, 0)
        neck.rotation_euler = (0, 1.0, 0)
        head.rotation_euler = (0.3, 0.6, 0)
        tail.rotation_euler = (0, -0.5, 0)
        for w in wheels:
            w.rotation_euler = (0, 0, 0)
        car.location.z = AX
        drv.rotation_euler = (0.1, 0.25, 0)
        spear.rotation_euler = (0, math.radians(-10), 0)
        dhead.rotation_euler = (math.radians(15), 0.4, 0)


frames = lp.render("bronze", "enemy", "chariot", {"walk": 4, "idle": 1}, pose, radius=19)
lp.contact_sheet([("bronze", frames, lp.unit_canvas(19)[1])], lp.PREVIEW / "enemy" / "chariot.png")
