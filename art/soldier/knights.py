"""Last Bastion: soldier `knights` (Ritter), middle ages. Player's knight: bright steel armour, open-face
bascinet with a team-blue plume, team-blue surcoat with a white cross, big team-blue heater shield with a
silver rim and a sword held up (enemy `knight`: bigger, bucket helm, red shield; `footman`: red tabard)."""
import math
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, prism, part, empty, mat

lp.setup()

STEEL = mat("steel", 0xB0B6C0, metal=0.4, rough=0.35)      # same steel as the enemy knight
STEEL_HI = mat("steel_hi", 0xC8CED6, metal=0.4, rough=0.3)
STEEL_DK = mat("steel_dk", 0x8C8C9C, metal=0.4, rough=0.45)
TEAM, WHITE = mat("team"), mat("white")

root = empty("root", rot=(0, 0, math.radians(-15)))
root.scale = (0.96, 0.96, 0.96)
hip = empty("hip", root, loc=(0, 0, 0.55))
legs = []
for k, y in enumerate((-0.16, 0.16)):
    leg = empty(f"leg{k}", hip, loc=(0, y, 0))
    part(f"greave{k}", STEEL, lambda bm: cyl(bm, 0.12, 0.52, M((0, 0, -0.5)), r2=0.13, segs=6), leg)
    part(f"boot{k}", STEEL_DK, lambda bm: box(bm, (0.32, 0.22, 0.12), M((0.06, 0, -0.55))), leg)
    legs.append(leg)

body = empty("body", hip)
part("mail", STEEL, lambda bm: cyl(bm, 0.36, 0.85, M((0, 0, -0.05)), r2=0.34, segs=8), body)
# blue surcoat over the mail, wider skirt; white cross on the camera side and front
part("surcoat", TEAM, lambda bm: cyl(bm, 0.45, 0.82, M((0, 0, -0.2)), r2=0.37, segs=8), body)
part("belt", mat("leather"), lambda bm: cyl(bm, 0.43, 0.08, M((0, 0, 0.15)), segs=8), body)
part("cross", WHITE, lambda bm: (box(bm, (0.36, 0.06, 0.1), M((0.1, -0.41, 0.33), rot=(0, 0, 0.25))),
                                 box(bm, (0.1, 0.06, 0.46), M((0.1, -0.41, 0.1), rot=(0, 0, 0.25)))), body)
part("paulds", STEEL_HI, lambda bm: (ball(bm, 0.2, M((0, -0.38, 0.6), scale=(1.1, 1, 0.8))),
                                     ball(bm, 0.2, M((0, 0.38, 0.6), scale=(1.1, 1, 0.8)))), body)
# head: open-face bascinet (face visible = ours), blue plume
head = empty("head", body, loc=(0.02, 0, 0.92))
part("face", mat("skin"), lambda bm: ball(bm, 0.27, M((0.16, -0.04, -0.06))), head)
part("helm", STEEL_HI, lambda bm: (ball(bm, 0.34, M((-0.1, 0, 0.1), scale=(1, 1, 1.0))),
                                   cyl(bm, 0.2, 0.28, M((-0.02, 0, 0.3)), r2=0.0, segs=8)), head)
part("aventail", STEEL_DK, lambda bm: cyl(bm, 0.33, 0.2, M((-0.04, 0, -0.32)), r2=0.3, segs=8), head)
part("nasal", STEEL_DK, lambda bm: box(bm, (0.07, 0.08, 0.24), M((0.4, -0.04, -0.14))), head)
part("plume", TEAM, lambda bm: ball(bm, 0.18, M((-0.25, 0, 0.5), scale=(1.4, 0.7, 0.9))), head)

# sword arm on the far side (+Y), sword held up
arm = empty("arm", body, loc=(0, 0.4, 0.55))
part("uarm", STEEL, lambda bm: cyl(bm, 0.11, 0.48, M((0, 0, -0.48)), segs=6), arm)
part("fist", STEEL_DK, lambda bm: ball(bm, 0.13, M((0, 0, -0.52))), arm)
sword = empty("sword", arm, loc=(0, 0, -0.52))
part("grip", mat("leather"), lambda bm: cyl(bm, 0.06, 0.28, M((0, 0, -0.16)), segs=5), sword)
part("pommel", mat("gold"), lambda bm: ball(bm, 0.08, M((0, 0, -0.2))), sword)
part("guard", mat("gold"), lambda bm: box(bm, (0.12, 0.42, 0.09), M((0, 0, 0.1))), sword)
part("blade", STEEL_HI, lambda bm: (box(bm, (0.19, 0.07, 0.78), M((0, 0, 0.18))),
                                    prism(bm, 0.19, 0.07, 0.2, M((0, 0, 0.96)))), sword)

# shield arm on the near side (-Y): big heater shield facing the camera, silver rim, white cross
sarm = empty("sarm", body, loc=(0.05, -0.42, 0.5))
part("sarmm", STEEL, lambda bm: cyl(bm, 0.11, 0.38, M((0, 0, -0.38)), segs=6), sarm)
shield = empty("shield", sarm, loc=(0.18, -0.22, -0.05))
part("rim", STEEL_HI, lambda bm: (box(bm, (0.92, 0.08, 0.48), M((0, 0, -0.02))),
                                  prism(bm, 0.92, 0.08, 0.62, M((0, 0, -0.02), rot=(0, math.pi, 0)))), shield)
part("board", TEAM, lambda bm: (box(bm, (0.76, 0.08, 0.38), M((0, -0.03, 0.04))),
                                prism(bm, 0.76, 0.08, 0.5, M((0, -0.03, 0.02), rot=(0, math.pi, 0)))), shield)
part("charge", WHITE, lambda bm: (box(bm, (0.13, 0.05, 0.7), M((0, -0.08, -0.34))),
                                  box(bm, (0.5, 0.05, 0.12), M((0, -0.08, 0.14)))), shield)


def pose(state, i, n):
    t = i / n * math.tau
    hip.location.z = 0.55
    body.rotation_euler.y = 0.0
    for leg in legs:
        leg.rotation_euler.y = 0
    sarm.rotation_euler.y = -0.3
    if state == "idle":  # guard: shield up, sword raised
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.2, 0.2
        arm.rotation_euler.y = -1.3
        sword.rotation_euler.y = 1.1
    elif state == "walk":  # stride, sword held up on the march
        s = math.sin(t)
        legs[0].rotation_euler.y = 0.5 * s
        legs[1].rotation_euler.y = -0.5 * s
        hip.location.z = 0.55 - 0.05 * abs(math.cos(t))
        arm.rotation_euler.y = -1.15 - 0.12 * s
        sword.rotation_euler.y = 0.95 + 0.12 * s
        sarm.rotation_euler.y = -0.3 + 0.1 * s
    else:  # fight: raise, strike down-forward, recover
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.35, 0.35
        hip.location.z = 0.52
        arm.rotation_euler.y = (-2.0, -1.2, -1.4)[i]
        sword.rotation_euler.y = (1.15, 3.4, 1.6)[i]  # blade back over the shoulder, forward-down, up
        body.rotation_euler.y = (-0.12, 0.25, 0.08)[i]


frames = lp.render("medieval", "soldier", "knights", {"idle": 1, "walk": 4, "fight": 3}, pose, radius=10)
lp.contact_sheet([("medieval", frames, lp.unit_canvas(10)[1])], lp.PREVIEW / "soldier" / "knights.png")
