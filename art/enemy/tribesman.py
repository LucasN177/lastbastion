"""Stone age basic enemy `tribesman` (Stammeskrieger): tanned warrior in hide loincloth and shoulder pelt,
wild hair, crude wooden spear held upright in the front hand. States: walk 6, idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

SKIN = mat("skin", 0xB5703F)      # tanned, close to the code colour 0xb5651d
HIDE = mat("hide", 0x6E4A2A)  # darker than the skin so the loincloth separates
FUR = mat("fur", 0xC9B48A)  # light pelt reads against the tanned skin
HAIR = mat("hair", 0x3A2614)
WOOD = mat("wood")
TIP = mat("rock_light")

HIP = 0.95
root = empty("root", rot=(0, 0, math.radians(-18)))
root.scale = (1.12, 1.12, 1.12)  # sized to fill the hit circle (orchestrator review); root is turned a bit toward the camera
body = empty("body", parent=root, loc=(0, 0, HIP))

# legs: thigh+shin in one chunky block, foot pointing +X
legs = []
for k, y in enumerate((-0.2, 0.2)):
    leg = empty(f"leg{k}", parent=body, loc=(0, y, 0))
    part(f"shin{k}", SKIN, lambda bm: cyl(bm, 0.14, HIP, M((0, 0, -HIP)), r2=0.17, segs=6), parent=leg)
    part(f"foot{k}", SKIN, lambda bm: box(bm, (0.38, 0.22, 0.14), M((0.08, 0, -HIP))), parent=leg)
    legs.append(leg)

# torso, loincloth, pelt
torso = empty("torso", parent=body)
part("chest", SKIN, lambda bm: cyl(bm, 0.36, 0.95, M((0, 0, 0.05), scale=(0.8, 1, 1)), r2=0.44, segs=6), parent=torso)
part("loin", HIDE, lambda bm: cyl(bm, 0.42, 0.42, M((0, 0, -0.28), scale=(0.85, 1, 1)), r2=0.38, segs=6), parent=torso)
part("flap", HIDE, lambda bm: box(bm, (0.08, 0.3, 0.3), M((0.34, 0, -0.5))), parent=torso)
part("pelt", FUR, lambda bm: (ball(bm, 0.5, M((0, 0.04, 0.92), scale=(0.75, 1.05, 0.45))),
                              ball(bm, 0.22, M((-0.12, 0.36, 0.62), scale=(1, 1, 1.3)))), parent=torso)

# head with wild hair and a beard
head = empty("head", parent=torso, loc=(0.05, 0, 1.22))
part("face", SKIN, lambda bm: ball(bm, 0.33, M((0.04, 0, 0.05))), parent=head)
part("nose", SKIN, lambda bm: box(bm, (0.12, 0.1, 0.12), M((0.36, 0, 0.0))), parent=head)
part("hair", HAIR, lambda bm: (ball(bm, 0.4, M((-0.1, 0, 0.18), scale=(1, 1.05, 0.85))),
                               ball(bm, 0.24, M((-0.32, 0, -0.08))),
                               box(bm, (0.16, 0.36, 0.18), M((0.26, 0, -0.32))),
                               *[cyl(bm, 0.12, 0.32, M((-0.1 + 0.12 * a, 0.2 * b, 0.42), rot=(0.6 * b, -0.5 + 0.3 * a, 0)), r2=0, segs=4)
                                 for a in (-1, 0, 1) for b in (-1, 1)]), parent=head)

# arms: far arm (+Y) holds the spear upright in front (keeps its long shadow inside the canvas); near arm swings
arms = []
for k, y in enumerate((-0.44, 0.44)):
    arm = empty(f"arm{k}", parent=torso, loc=(0, y, 0.82))
    part(f"limb{k}", SKIN, lambda bm: cyl(bm, 0.12, 0.8, M((0, 0, -0.8)), r2=0.14, segs=6), parent=arm)
    part(f"fist{k}", SKIN, lambda bm: ball(bm, 0.15, M((0, 0, -0.85))), parent=arm)
    arms.append(arm)
spear = empty("spear", parent=arms[1], loc=(0, 0, -0.85))
part("shaft", WOOD, lambda bm: cyl(bm, 0.07, 2.0, M((0, 0, -0.65)), r2=0.06, segs=5), parent=spear)
part("tip", TIP, lambda bm: cyl(bm, 0.14, 0.42, M((0, 0, 1.3)), r2=0.0, segs=4), parent=spear)
part("wrap", HIDE, lambda bm: cyl(bm, 0.1, 0.14, M((0, 0, 1.22)), segs=5), parent=spear)

arms[1].rotation_euler.y = math.radians(-50)  # forearm forward, spear in front of the body


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        s = math.sin(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.5 * s, -0.5 * s
        body.location.z = HIP - 0.07 * abs(math.cos(t))  # low on the double stance, high mid-stride
        torso.rotation_euler = (0, 0.1, 0)
        arms[1].rotation_euler.y = math.radians(-50) + 0.12 * s
        spear.rotation_euler.y = math.radians(50) - 0.12 * s + 0.12  # spear stays upright, leaning forward
        arms[0].rotation_euler.y = -0.6 * s
        head.rotation_euler = (0, 0, 0)
    else:  # stunned: slumped, head hanging, spear drooping
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.08
        torso.rotation_euler = (math.radians(-12), 0.35, 0)
        arms[1].rotation_euler.y = math.radians(-20)
        spear.rotation_euler.y = math.radians(-5)
        arms[0].rotation_euler.y = 0.2
        head.rotation_euler = (math.radians(15), 0.45, 0)
    # keep the foot point on the anchor: legs are symmetric around x = 0


frames = lp.render("stone", "enemy", "tribesman", {"walk": 6, "idle": 1}, pose, radius=14)
lp.contact_sheet([("stone", frames, lp.unit_canvas(14)[1])], lp.PREVIEW / "enemy" / "tribesman.png")
