"""Stone age fast enemy `wolf` (Wolf): lean grey wolf in a running lope, head forward and low, pointed
ears, bushy tail, light belly and muzzle, darker back. States: walk 6 (gallop loop), idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

FUR = mat("fur_grey", 0x8E8A84)     # close to the code colour 0x9e9e9e, slightly warm
BACK = mat("back", 0x5F5A54)        # darker saddle
LIGHT = mat("light", 0xCFC8BC)      # belly, muzzle, tail tip
LEG = mat("leg", 0x7A766F)
DARK = mat("dark")                  # nose, inner ears

HIP = 0.56
X = (0, math.pi / 2, 0)             # rotation that turns a +Z cylinder toward +X
root = empty("root", rot=(0, 0, math.radians(-14)))  # turned a bit toward the camera
body = empty("body", parent=root, loc=(0, 0, HIP))

# torso: deep chest in front, narrow waist, dark saddle on top, light belly below
part("torso", FUR, lambda bm: (ball(bm, 0.5, M((0.0, 0, 0.0), scale=(0.95, 0.46, 0.4))),
                               ball(bm, 0.5, M((0.22, 0, 0.02), scale=(0.55, 0.52, 0.5)))), parent=body)
part("saddle", BACK, lambda bm: ball(bm, 0.5, M((-0.04, 0, 0.1), scale=(0.8, 0.4, 0.3))), parent=body)
part("belly", LIGHT, lambda bm: ball(bm, 0.5, M((0.12, 0, -0.1), scale=(0.6, 0.38, 0.26))), parent=body)

# head: forward and low, long light muzzle, tall pointed ears
neck = empty("neck", parent=body, loc=(0.34, 0, 0.08))
part("ruff", FUR, lambda bm: ball(bm, 0.24, M((0.1, 0, 0.02), scale=(1.0, 1.0, 1.1))), parent=neck)
head = empty("head", parent=neck, loc=(0.26, 0, 0.0))
part("skull", FUR, lambda bm: ball(bm, 0.21, M((0, 0, 0.02), scale=(1.15, 1.0, 0.95))), parent=head)
part("muzzle", LIGHT, lambda bm: cyl(bm, 0.1, 0.3, M((0.1, 0, -0.04), rot=X), r2=0.05, segs=5), parent=head)
part("nose", DARK, lambda bm: ball(bm, 0.05, M((0.4, 0, -0.03))), parent=head)
part("ears", BACK, lambda bm: [cyl(bm, 0.1, 0.32, M((-0.05, y, 0.13), rot=(-2.2 * y, -0.25, 0)), r2=0, segs=4)
                               for y in (-0.1, 0.1)], parent=head)

# bushy tail: thick, light tip
tail = empty("tail", parent=body, loc=(-0.42, 0, 0.08))
part("brush", FUR, lambda bm: ball(bm, 0.5, M((-0.22, 0, 0), scale=(0.6, 0.28, 0.26))), parent=tail)
part("tiptail", LIGHT, lambda bm: ball(bm, 0.5, M((-0.47, 0, 0), scale=(0.22, 0.2, 0.19))), parent=tail)
part("tailtop", BACK, lambda bm: ball(bm, 0.5, M((-0.2, 0, 0.06), scale=(0.45, 0.18, 0.14))), parent=tail)

# legs: pivots at shoulder/hip, length HIP + 0.1 down to the ground
L = HIP + 0.08
legs = []
for k, (x, y) in enumerate(((0.3, -0.11), (0.3, 0.11), (-0.3, -0.11), (-0.3, 0.11))):
    leg = empty(f"leg{k}", parent=body, loc=(x, y, -0.08))
    hind = x < 0
    part(f"limb{k}", LEG, lambda bm, h=hind: (cyl(bm, 0.07, L, M((0, 0, -L)), r2=0.1 if h else 0.08, segs=5),
                                             *( [ball(bm, 0.5, M((-0.02, 0, -0.08), scale=(0.3, 0.16, 0.34)))] if h else [])), parent=leg)
    part(f"paw{k}", LEG, lambda bm: box(bm, (0.16, 0.1, 0.06), M((0.04, 0, -L))), parent=leg)
    legs.append(leg)

PHASE = (0.0, 0.5, math.pi, math.pi + 0.5)  # rotary gallop: front pair, then hind pair


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for leg, p in zip(legs, PHASE):
            leg.rotation_euler = (0, 0.65 * math.sin(t + p), 0)
        body.location.z = HIP + 0.05 * math.sin(t + 0.3)
        body.location.x = 0
        body.rotation_euler = (0, 0.1 * math.sin(t), 0)  # rocking: stretch, then gather
        neck.rotation_euler = (0, 0.25 - 0.1 * math.sin(t), 0)  # head low and forward
        head.rotation_euler = (0, -0.05, 0)
        tail.rotation_euler = (0.25 * math.sin(t), -0.35 + 0.15 * math.cos(t), 0.2 * math.sin(t))
    else:  # stunned: legs splayed, sagging, head hanging and tilted, tail down
        for leg, s in zip(legs, (-0.25, -0.2, 0.25, 0.2)):
            leg.rotation_euler = (0.12 * (1 if leg.location.y > 0 else -1), s, 0)
        body.location.z = HIP - 0.06
        body.location.x = 0
        body.rotation_euler = (0.08, 0.05, 0)
        neck.rotation_euler = (0.2, 0.55, 0)
        head.rotation_euler = (0.45, 0.25, 0)
        tail.rotation_euler = (0, -0.8, 0)  # droops


frames = lp.render("stone", "enemy", "wolf", {"walk": 6, "idle": 1}, pose, radius=12)
lp.contact_sheet([("stone", frames, lp.unit_canvas(12)[1])], lp.PREVIEW / "enemy" / "wolf.png")
