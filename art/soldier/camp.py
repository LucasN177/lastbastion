"""Last Bastion: soldier `camp` (Keulenkrieger), stone age. Player's club warrior: fur tunic, big club,
team-blue headband, chest stripe and hide shield (enemy tribesman: brown, spear, no blue)."""
import math
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, part, empty, mat

lp.setup()
TUNIC = 0xB5651D  # troop colour from towers.ts

root = empty("root")
root.scale = (0.86, 0.86, 0.86)  # keeps the forward shadow inside the canvas
hip = empty("hip", root, loc=(0, 0, 0.55))
legs = []
for k, y in enumerate((-0.15, 0.15)):
    leg = empty(f"leg{k}", hip, loc=(0, y, 0))
    part(f"shin{k}", mat("skin_dark"), lambda bm: box(bm, (0.2, 0.2, 0.5), M((0, 0, -0.5))), leg)
    part(f"foot{k}", mat("hide"), lambda bm: box(bm, (0.3, 0.22, 0.12), M((0.05, 0, -0.55))), leg)
    legs.append(leg)

body = empty("body", hip)
part("tunic", mat("tunic", TUNIC), lambda bm: cyl(bm, 0.42, 0.75, M((0, 0, -0.15)), r2=0.3, segs=7), body)
part("belt", mat("wood_dark"), lambda bm: cyl(bm, 0.36, 0.08, M((0, 0, 0.12)), segs=7), body)
# blue body paint / sash across the chest
part("sash", mat("team"), lambda bm: box(bm, (0.12, 0.66, 0.1), M((0.2, 0, 0.3), rot=(0.55, 0, 0))), body)
part("head", mat("skin"), lambda bm: ball(bm, 0.34, M((0.03, 0, 0.9))), body)
part("hair", mat("dark"), lambda bm: ball(bm, 0.34, M((-0.06, 0, 1.0), scale=(1, 1.02, 0.75))), body)
part("band", mat("team"), lambda bm: cyl(bm, 0.36, 0.12, M((0.02, 0, 0.95)), segs=8), body)
part("nose", mat("skin"), lambda bm: box(bm, (0.1, 0.08, 0.1), M((0.37, 0, 0.84))), body)

# club arm on the near (right, -Y) side
arm = empty("arm", body, loc=(0, -0.32, 0.5))
part("uarm", mat("skin"), lambda bm: box(bm, (0.16, 0.16, 0.45), M((0, 0, -0.45))), arm)
club = empty("club", arm, loc=(0, 0, -0.4), rot=(0, 1.0, 0))
part("handle", mat("wood_dark"), lambda bm: cyl(bm, 0.07, 0.9, M((0, 0, -0.1)), r2=0.12), club)
part("knob", mat("wood"), lambda bm: ball(bm, 0.25, M((0, 0, 0.84), scale=(1, 1, 1.35))), club)

# blue hide shield on the far arm, held in front
sarm = empty("sarm", body, loc=(0.05, 0.36, 0.45))
part("sarmm", mat("skin"), lambda bm: box(bm, (0.15, 0.15, 0.35), M((0, 0, -0.35))), sarm)
shield = empty("shield", sarm, loc=(0.42, -0.15, -0.36), rot=(0, math.pi / 2, -1.0))
part("shieldf", mat("team"), lambda bm: cyl(bm, 0.3, 0.06, M((0, 0, 0)), segs=8), shield)
part("shieldr", mat("hide"), lambda bm: cyl(bm, 0.34, 0.04, M((0, 0, -0.03)), segs=8), shield)


def pose(state, i, n):
    t = i / n * math.tau
    for leg in legs:
        leg.rotation_euler.y = 0
    body.rotation_euler.y = 0.0
    hip.location.z = 0.55
    sarm.rotation_euler.y = -0.2
    if state == "idle":
        arm.rotation_euler.y = -1.1
        club.rotation_euler.y = 1.3
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.15, 0.15
    elif state == "walk":
        s = math.sin(t)
        legs[0].rotation_euler.y = 0.5 * s
        legs[1].rotation_euler.y = -0.5 * s
        hip.location.z = 0.55 - 0.04 * abs(math.cos(t))
        arm.rotation_euler.y = -1.0 - 0.15 * s
        club.rotation_euler.y = 1.25
        sarm.rotation_euler.y = -0.2 + 0.15 * s
    else:  # fight: wind-up, strike, follow-through
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = -0.3, 0.3
        hip.location.z = 0.52
        arm.rotation_euler.y = (-1.9, -0.9, -0.2)[i]
        club.rotation_euler.y = (1.0, 3.1, 2.2)[i]
        body.rotation_euler.y = (-0.12, 0.2, 0.28)[i]


frames = lp.render("stone", "soldier", "camp", {"idle": 1, "walk": 4, "fight": 3}, pose, radius=10)
lp.contact_sheet([("stone", frames, lp.unit_canvas(10)[1])], lp.PREVIEW / "soldier" / "camp.png")
