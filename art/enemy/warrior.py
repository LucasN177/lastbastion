"""Bronze age basic enemy `warrior` (Bronzekrieger): infantryman in gleaming bronze helmet with a tall
red-brown crest, bronze breastplate, linen kilt, bronze greaves, round bronze shield on the near arm and
a bronze-tipped spear held upright. States: walk 6, idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

BRONZE = mat("bronze", 0xCD7F32, metal=0.4, rough=0.4)      # code colour
BRONZE_HI = mat("bronze_hi", 0xE0A050, metal=0.4, rough=0.35)  # helmet / shield boss: lighter, as in the code graphic
BRONZE_DK = mat("bronze_dark", metal=0.3, rough=0.5)
SKIN = mat("skin")
LINEN = mat("linen")
CREST = mat("crest", 0x8A2A1A)
WOOD = mat("wood_dark")

HIP = 0.95
root = empty("root", rot=(0, 0, math.radians(-18)))
root.scale = (1.0, 1.15, 1.0)  # chunky: fill the hit circle
body = empty("body", parent=root, loc=(0, 0, HIP))

# legs: skin thigh, bronze greave, dark sandal
legs = []
for k, y in enumerate((-0.2, 0.2)):
    leg = empty(f"leg{k}", parent=body, loc=(0, y, 0))
    part(f"thigh{k}", SKIN, lambda bm: cyl(bm, 0.15, 0.45, M((0, 0, -0.45)), r2=0.17, segs=6), parent=leg)
    part(f"greave{k}", BRONZE, lambda bm: cyl(bm, 0.14, 0.45, M((0, 0, -HIP + 0.08)), r2=0.18, segs=6), parent=leg)
    part(f"foot{k}", WOOD, lambda bm: box(bm, (0.4, 0.22, 0.12), M((0.08, 0, -HIP))), parent=leg)
    legs.append(leg)

# torso: bronze breastplate, linen kilt with bronze belt
torso = empty("torso", parent=body)
part("chest", BRONZE, lambda bm: cyl(bm, 0.4, 0.95, M((0, 0, 0.05), scale=(0.85, 1, 1)), r2=0.5, segs=6), parent=torso)
part("belt", BRONZE_DK, lambda bm: cyl(bm, 0.43, 0.14, M((0, 0, 0.0), scale=(0.85, 1, 1)), segs=6), parent=torso)
part("kilt", LINEN, lambda bm: cyl(bm, 0.42, 0.45, M((0, 0, -0.45), scale=(0.85, 1, 1)), r2=0.42, segs=6), parent=torso)
part("pauld", BRONZE_HI, lambda bm: ball(bm, 0.5, M((0, 0, 0.92), scale=(0.75, 1.05, 0.35))), parent=torso)

# head: face, bronze helmet with cheek guards and a tall front-to-back crest
head = empty("head", parent=torso, loc=(0.05, 0, 1.22))
part("face", SKIN, lambda bm: ball(bm, 0.3, M((0.06, 0, 0.0))), parent=head)
part("helm", BRONZE_HI, lambda bm: (ball(bm, 0.38, M((-0.02, 0, 0.12), scale=(1.05, 1.05, 0.95))),
                                    box(bm, (0.22, 0.08, 0.3), M((0.18, -0.3, -0.22))),
                                    box(bm, (0.22, 0.08, 0.3), M((0.18, 0.3, -0.22))),
                                    box(bm, (0.3, 0.6, 0.1), M((-0.3, 0, -0.18)))), parent=head)
part("crest", CREST, lambda bm: (cyl(bm, 0.42, 0.12, M((-0.1, 0.06, 0.48), rot=(math.pi / 2, 0, 0)), segs=10),
                                 box(bm, (0.16, 0.12, 0.5), M((-0.5, 0, -0.2), rot=(0, 0.35, 0)))), parent=head)

# arms: far arm (+Y) holds the spear upright; near arm (-Y) carries the round shield toward the camera
arms = []
for k, y in enumerate((-0.48, 0.48)):
    arm = empty(f"arm{k}", parent=torso, loc=(0, y, 0.82))
    part(f"limb{k}", SKIN, lambda bm: cyl(bm, 0.13, 0.8, M((0, 0, -0.8)), r2=0.15, segs=6), parent=arm)
    part(f"fist{k}", SKIN, lambda bm: ball(bm, 0.15, M((0, 0, -0.85))), parent=arm)
    arms.append(arm)
spear = empty("spear", parent=arms[1], loc=(0, 0, -0.85))
part("shaft", WOOD, lambda bm: cyl(bm, 0.07, 2.1, M((0, 0, -0.7)), r2=0.06, segs=5), parent=spear)
part("tip", BRONZE_HI, lambda bm: cyl(bm, 0.15, 0.5, M((0, 0, 1.38)), r2=0.0, segs=4), parent=spear)
shield = empty("shield", parent=arms[0], loc=(0.1, -0.22, -0.3))
part("disc", BRONZE, lambda bm: cyl(bm, 0.5, 0.1, M((0, 0, 0), rot=(math.pi / 2, 0, 0)), segs=8), parent=shield)
part("rim", BRONZE_DK, lambda bm: cyl(bm, 0.55, 0.06, M((0, 0.04, 0), rot=(math.pi / 2, 0, 0)), segs=8), parent=shield)
part("boss", BRONZE_HI, lambda bm: ball(bm, 0.17, M((0, -0.1, 0), scale=(1, 0.6, 1))), parent=shield)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":  # confident march: long stride, upright, shield steady, spear tilted forward
        s = math.sin(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.55 * s, -0.55 * s
        body.location.z = HIP - 0.07 * abs(math.cos(t))
        torso.rotation_euler = (0, 0.06, 0)
        arms[1].rotation_euler.y = math.radians(-50) + 0.1 * s
        spear.rotation_euler.y = math.radians(50) - 0.1 * s + 0.15
        arms[0].rotation_euler = (0, math.radians(-55) - 0.1 * s, 0)
        shield.rotation_euler.y = math.radians(55)
        head.rotation_euler = (0, 0, 0)
    else:  # stunned: slumped, head hanging, spear and shield lowered
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.08
        torso.rotation_euler = (math.radians(-10), 0.35, 0)
        arms[1].rotation_euler.y = math.radians(-15)
        spear.rotation_euler.y = math.radians(-25)
        arms[0].rotation_euler = (0, 0.25, 0)
        shield.rotation_euler.y = 0
        head.rotation_euler = (math.radians(15), 0.45, 0)


frames = lp.render("bronze", "enemy", "warrior", {"walk": 6, "idle": 1}, pose, radius=15, shadow=lp.args().get("shadow") != "0")
lp.contact_sheet([("bronze", frames, lp.unit_canvas(15)[1])], lp.PREVIEW / "enemy" / "warrior.png")
