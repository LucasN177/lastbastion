"""Middle ages fast enemy `horseman` (Reiter): light cavalryman galloping right. Dark brown horse with
a long forward-stretched neck, chunky black mane and tail, red caparison with ochre trim; rider in mail
with an iron nasal helm, leaning forward, lance couched forward, small red shield on the near side.
States: walk 6 (gallop loop), idle 1 (stunned: horse stopped, head low, rider slumped)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

HORSE = mat("horse", 0x5D4037)      # code colour
HORSE_DK = mat("horse_dark", 0x3A2A1C)
MANE = mat("mane", 0x24180F)
HOOF = mat("hoof", "dark")
RED = mat("red")
OCHRE = mat("ochre", 0xC8902E)
MAIL = mat("mail", 0x8C8C9C)        # code colour of the rider head
IRON = mat("iron", metal=0.3, rough=0.5)
STEEL = mat("steel", metal=0.4, rough=0.4)
SKIN = mat("skin")
WOOD = mat("wood")
LEATHER = mat("leather")

HIP = 1.3                           # body centre height
X = (0, math.pi / 2, 0)             # turns a +Z cylinder toward +X
root = empty("root", rot=(0, 0, math.radians(-14)))
body = empty("body", parent=root, loc=(0, 0, HIP))

# horse torso: barrel, deep chest in front, round rump behind
part("barrel", HORSE, lambda bm: (ball(bm, 0.5, M((0, 0, 0), scale=(1.9, 0.78, 0.78))),
                                  ball(bm, 0.5, M((0.5, 0, 0.02), scale=(0.95, 0.82, 0.92))),
                                  ball(bm, 0.5, M((-0.6, 0, 0.06), scale=(0.85, 0.84, 0.86)))), parent=body)
# caparison: red cloth over the middle, ochre hem band
part("cloth", RED, lambda bm: cyl(bm, 0.5, 0.62, M((-0.12, 0, -0.18), scale=(1.12, 0.92, 1)), r2=0.47, segs=8), parent=body)
part("hem", OCHRE, lambda bm: cyl(bm, 0.52, 0.12, M((-0.12, 0, -0.26), scale=(1.12, 0.94, 1)), segs=8), parent=body)
part("saddle", LEATHER, lambda bm: box(bm, (0.5, 0.5, 0.14), M((-0.12, 0, 0.38))), parent=body)

# neck and head: stretched forward and up, head angled down, black mane on top
neck = empty("neck", parent=body, loc=(0.72, 0, 0.18), rot=(0, math.radians(-50), 0))
part("neckm", HORSE, lambda bm: cyl(bm, 0.28, 1.0, M((0, 0, 0), rot=X), r2=0.21, segs=6), parent=neck)
part("mane", MANE, lambda bm: box(bm, (0.9, 0.16, 0.22), M((0.45, 0, 0.12), rot=(0, 0.05, 0))), parent=neck)
head = empty("head", parent=neck, loc=(0.98, 0, 0), rot=(0, math.radians(95), 0))
part("skull", HORSE, lambda bm: (ball(bm, 0.5, M((0.02, 0, 0), scale=(0.56, 0.4, 0.46))),
                                  cyl(bm, 0.17, 0.52, M((0.1, 0, -0.02), rot=X), r2=0.14, segs=6)), parent=head)
part("muzzle", HORSE_DK, lambda bm: ball(bm, 0.5, M((0.58, 0, -0.03), scale=(0.24, 0.26, 0.24))), parent=head)
part("ears", MANE, lambda bm: [cyl(bm, 0.06, 0.2, M((-0.08, y, 0.14), rot=(-2.5 * y, -0.3, 0)), r2=0, segs=4)
                               for y in (-0.1, 0.1)], parent=head)

# tail: chunky flowing brush
tail = empty("tail", parent=body, loc=(-0.95, 0, 0.18))
part("tailm", MANE, lambda bm: (ball(bm, 0.5, M((-0.24, 0, -0.08), scale=(0.6, 0.26, 0.32), rot=(0, 0.4, 0))),
                                ball(bm, 0.5, M((-0.42, 0, -0.32), scale=(0.42, 0.22, 0.28), rot=(0, 1.0, 0)))), parent=tail)

# legs: pivot at shoulder/hip, upper + lower segment with a knee pivot, dark hoof
UP, LO = 0.5, 0.55
legs, knees = [], []
for k, (x, y) in enumerate(((0.62, -0.22), (0.62, 0.22), (-0.62, -0.22), (-0.62, 0.22))):
    leg = empty(f"leg{k}", parent=body, loc=(x, y, -0.15))
    part(f"thigh{k}", HORSE, lambda bm: cyl(bm, 0.12, UP, M((0, 0, -UP)), r2=0.2, segs=6), parent=leg)
    knee = empty(f"knee{k}", parent=leg, loc=(0, 0, -UP))
    part(f"shin{k}", HORSE_DK, lambda bm: cyl(bm, 0.09, LO, M((0, 0, -LO)), r2=0.11, segs=5), parent=knee)
    part(f"hoof{k}", HOOF, lambda bm: cyl(bm, 0.12, 0.12, M((0.02, 0, -LO - 0.06)), r2=0.1, segs=6), parent=knee)
    legs.append(leg)
    knees.append(knee)

# rider: seated on the saddle, leaning forward
rider = empty("rider", parent=body, loc=(-0.12, 0, 0.45))
part("hips", MAIL, lambda bm: box(bm, (0.42, 0.6, 0.2), M((0, 0, 0))), parent=rider)
part("thighs", LEATHER, lambda bm: [cyl(bm, 0.11, 0.55, M((0, y, 0.05), rot=(0, 2.4, 0)), r2=0.1, segs=5)
                                    for y in (-0.36, 0.36)], parent=rider)
torso = empty("torso", parent=rider, loc=(0, 0, 0.15))
part("chest", MAIL, lambda bm: cyl(bm, 0.3, 0.68, M((0, 0, 0), scale=(0.85, 1, 1)), r2=0.36, segs=6), parent=torso)
part("tabard", OCHRE, lambda bm: box(bm, (0.5, 0.4, 0.48), M((0.04, 0, 0.06))), parent=torso)
head_r = empty("rhead", parent=torso, loc=(0.04, 0, 0.82))
part("face", SKIN, lambda bm: ball(bm, 0.22, M((0.06, 0, -0.02))), parent=head_r)
part("helm", IRON, lambda bm: (cyl(bm, 0.3, 0.46, M((0, 0, -0.04)), r2=0.0, segs=8),
                               box(bm, (0.06, 0.06, 0.22), M((0.26, 0, -0.18)))), parent=head_r)
# near arm (-Y): small red shield; far arm (+Y): lance couched forward
arm_n = empty("arm_n", parent=torso, loc=(0, -0.36, 0.6))
part("arm_nm", MAIL, lambda bm: cyl(bm, 0.1, 0.5, M((0, 0, -0.5))), parent=arm_n)
shield = empty("shield", parent=arm_n, loc=(0.05, -0.16, -0.36))
part("sh", RED, lambda bm: (box(bm, (0.6, 0.08, 0.44), M((0, 0, -0.06), rot=(math.pi / 2, 0, 0))),
                             cyl(bm, 0.3, 0.08, M((0, 0.04, -0.12), rot=(math.pi / 2, 0, 0)), r2=0.0, segs=3)), parent=shield)
part("shtrim", OCHRE, lambda bm: box(bm, (0.1, 0.1, 0.4), M((0, -0.03, -0.25))), parent=shield)
arm_f = empty("arm_f", parent=torso, loc=(0, 0.36, 0.6))
part("arm_fm", MAIL, lambda bm: cyl(bm, 0.1, 0.5, M((0, 0, -0.5))), parent=arm_f)
lance = empty("lance", parent=arm_f, loc=(0, 0, -0.5))
part("shaft", WOOD, lambda bm: cyl(bm, 0.07, 1.8, M((-0.6, 0, 0), rot=X), r2=0.055, segs=5), parent=lance)
part("tip", STEEL, lambda bm: cyl(bm, 0.12, 0.38, M((1.2, 0, 0), rot=X), r2=0.0, segs=4), parent=lance)
part("pennon", RED, lambda bm: box(bm, (0.34, 0.05, 0.24), M((0.92, 0, -0.22))), parent=lance)

# transverse gallop: hind pair, then front pair
PHASE = (0.0, 0.45, math.pi, math.pi + 0.45)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for k, (leg, knee, p) in enumerate(zip(legs, knees, PHASE)):
            s = math.sin(t + p)
            front = k < 2
            leg.rotation_euler = (0, 0.6 * s, 0)
            # fold the lower leg while it swings forward (front: knee bends back, hind: hock forward)
            fold = max(0.0, math.cos(t + p))
            knee.rotation_euler = (0, (-1.1 if front else 0.9) * fold, 0)
        body.location.z = HIP + 0.08 * math.sin(2 * t + 0.4)
        body.rotation_euler = (0, 0.1 * math.sin(t), 0)
        neck.rotation_euler = (0, math.radians(-38) - 0.12 * math.sin(t), 0)
        head.rotation_euler = (0, math.radians(62), 0)
        tail.rotation_euler = (0.2 * math.sin(t), -0.25 + 0.2 * math.cos(t), 0)
        rider.rotation_euler = (0, 0.06 * math.sin(t + 1), 0)
        rider.location.z = 0.45 - 0.05 * math.sin(2 * t + 1.2)
        torso.rotation_euler = (0, math.radians(28), 0)          # leaning into the charge
        head_r.rotation_euler = (0, math.radians(-20), 0)
        arm_f.rotation_euler = (0, math.radians(-80), 0)
        lance.rotation_euler = (0, math.radians(2) + 0.04 * math.sin(t), 0)  # roughly level, tip forward
        arm_n.rotation_euler = (0, math.radians(-40), 0)
        shield.rotation_euler = (0, math.radians(15), 0)
    else:  # stunned: legs planted, head hanging, rider slumped, lance drooping
        for k, (leg, knee) in enumerate(zip(legs, knees)):
            leg.rotation_euler = (0, (-0.15 if k < 2 else 0.15), 0)
            knee.rotation_euler = (0, 0.1, 0)
        body.location.z = HIP - 0.05
        body.rotation_euler = (0, 0.05, 0)
        neck.rotation_euler = (0, math.radians(10), 0)
        head.rotation_euler = (0, math.radians(70), 0)
        tail.rotation_euler = (0, -1.0, 0)
        rider.rotation_euler = (0, 0, 0)
        rider.location.z = 0.42
        torso.rotation_euler = (math.radians(-12), math.radians(40), 0)
        head_r.rotation_euler = (math.radians(15), math.radians(40), 0)
        arm_f.rotation_euler = (0, math.radians(-10), 0)
        lance.rotation_euler = (0, math.radians(45), 0)
        arm_n.rotation_euler = (0, 0.2, 0)
        shield.rotation_euler = (0, 0, 0)


frames = lp.render("medieval", "enemy", "horseman", {"walk": 6, "idle": 1}, pose, radius=18)
lp.contact_sheet([("medieval", frames, lp.unit_canvas(18)[1])], lp.PREVIEW / "enemy" / "horseman.png")
