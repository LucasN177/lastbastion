"""Middle ages heavy enemy `knight` (Ritter): bulky knight on foot in shiny steel plate, a bucket great helm
with a dark visor slit and a small red plume, broad pauldrons, a big red heater shield with a gold border
and a gold charge on the near arm and a long sword in the far hand. States: walk 6 (heavy march),
idle 1 (stunned: slumped, shield lowered)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part, prism

lp.setup()

STEEL = mat("steel", 0xB0B6C0, metal=0.4, rough=0.35)        # code colour, stays bright in this rig
STEEL_HI = mat("steel_hi", 0xC8CED6, metal=0.4, rough=0.3)    # helm, pauldrons
STEEL_DK = mat("steel_dk", 0x8C8C9C, metal=0.4, rough=0.45)   # joints, belt (visor colour of the code)
VISOR = mat("visor", 0x1E1610)
RED = mat("red", 0xB71C1C)
GOLD = mat("gold", 0xF0C674, metal=0.3, rough=0.4)
LEATHER = mat("leather")

R = 19
HIP = 0.9
root = empty("root", rot=(0, 0, math.radians(-18)))
root.scale = (1.4, 1.5, 1.2)  # bulky: fills the big hit circle
body = empty("body", parent=root, loc=(0, 0, HIP))

# legs: plate cuisses, poleyn knees, greaves, broad sabatons
legs = []
for k, y in enumerate((-0.22, 0.22)):
    leg = empty(f"leg{k}", parent=body, loc=(0, y, 0))
    part(f"thigh{k}", STEEL, lambda bm: cyl(bm, 0.17, 0.48, M((0, 0, -0.48)), r2=0.2, segs=6), parent=leg)
    part(f"knee{k}", STEEL_DK, lambda bm: ball(bm, 0.16, M((0.05, 0, -0.48))), parent=leg)
    part(f"greave{k}", STEEL, lambda bm: (cyl(bm, 0.16, 0.42, M((0, 0, -HIP + 0.04)), r2=0.18, segs=6),
                                          box(bm, (0.46, 0.26, 0.14), M((0.08, 0, -HIP)))), parent=leg)
    legs.append(leg)

# torso: barrel breastplate, faulds skirt, belt, big pauldrons
torso = empty("torso", parent=body)
part("chest", STEEL, lambda bm: cyl(bm, 0.46, 0.95, M((0, 0, 0.02), scale=(0.9, 1, 1)), r2=0.55, segs=8), parent=torso)
part("faulds", STEEL_DK, lambda bm: cyl(bm, 0.5, 0.4, M((0, 0, -0.4), scale=(0.9, 1, 1)), r2=0.46, segs=8), parent=torso)
part("belt", LEATHER, lambda bm: cyl(bm, 0.5, 0.1, M((0, 0, 0.0), scale=(0.92, 1, 1)), segs=8), parent=torso)
part("paulds", STEEL_HI, lambda bm: (ball(bm, 0.3, M((0, -0.5, 0.86), scale=(1.1, 1, 0.75))),
                                     ball(bm, 0.3, M((0, 0.5, 0.86), scale=(1.1, 1, 0.75)))), parent=torso)

# head: bucket great helm (flat top), dark visor slit across the front, small red plume on top
head = empty("head", parent=torso, loc=(0.03, 0, 1.15))
part("helm", STEEL_HI, lambda bm: cyl(bm, 0.38, 0.7, M((0, 0, -0.2)), r2=0.34, segs=8), parent=head)
part("visor", VISOR, lambda bm: (cyl(bm, 0.39, 0.12, M((0, 0, 0.12), scale=(1, 1, 1)), segs=8),
                                 box(bm, (0.12, 0.12, 0.3), M((0.35, 0, -0.16)))), parent=head)
part("plume", RED, lambda bm: (ball(bm, 0.24, M((-0.1, 0, 0.62), scale=(1.3, 0.8, 1.1))),
                               cyl(bm, 0.06, 0.12, M((-0.02, 0, 0.48)), segs=5)), parent=head)

# arms: far arm (+Y) holds the long sword; near arm (-Y) carries the big heater shield toward the camera
arms = []
for k, y in enumerate((-0.55, 0.55)):
    arm = empty(f"arm{k}", parent=torso, loc=(0, y, 0.8))
    part(f"limb{k}", STEEL, lambda bm: cyl(bm, 0.15, 0.78, M((0, 0, -0.78)), r2=0.17, segs=6), parent=arm)
    part(f"fist{k}", STEEL_DK, lambda bm: ball(bm, 0.17, M((0, 0, -0.85))), parent=arm)
    arms.append(arm)
sword = empty("sword", parent=arms[1], loc=(0, 0, -0.85))
part("grip", LEATHER, lambda bm: cyl(bm, 0.07, 0.4, M((0, 0, -0.25)), segs=5), parent=sword)
part("pommel", GOLD, lambda bm: ball(bm, 0.1, M((0, 0, -0.28))), parent=sword)
part("guard", GOLD, lambda bm: box(bm, (0.14, 0.5, 0.1), M((0, 0, 0.12))), parent=sword)
part("blade", STEEL_HI, lambda bm: (box(bm, (0.16, 0.06, 1.25), M((0, 0, 0.2))),
                                    prism(bm, 0.16, 0.06, 0.2, M((0, 0, 1.45)))), parent=sword)

# heater shield in the XZ plane (faces -Y): gold board behind a slightly smaller red face = gold border;
# chunky gold charge (pale with a round boss) on the face
shield = empty("shield", parent=arms[0], loc=(0.12, -0.3, -0.35))
part("rim", GOLD, lambda bm: (box(bm, (1.2, 0.1, 0.62), M((0, 0, -0.02))),
                              prism(bm, 1.2, 0.1, 0.8, M((0, 0, -0.02), rot=(0, math.pi, 0)))), parent=shield)
part("board", RED, lambda bm: (box(bm, (1.0, 0.1, 0.5), M((0, -0.04, 0.0))),
                               prism(bm, 1.0, 0.1, 0.66, M((0, -0.04, 0.0), rot=(0, math.pi, 0)))), parent=shield)
part("charge", GOLD, lambda bm: (box(bm, (0.2, 0.06, 0.95), M((0, -0.1, -0.5))),
                                 ball(bm, 0.2, M((0, -0.12, 0.08), scale=(1, 0.5, 1)))), parent=shield)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":  # heavy march: short stride, deep bob, shield held up, sword sloped on the shoulder
        s = math.sin(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.42 * s, -0.42 * s
        body.location.z = HIP - 0.1 * abs(math.cos(t))
        torso.rotation_euler = (0.04 * s, 0.08, 0)
        arms[1].rotation_euler.y = math.radians(-40) + 0.08 * s
        sword.rotation_euler.y = math.radians(30) - 0.08 * s
        arms[0].rotation_euler = (0, math.radians(-35) - 0.06 * s, 0)
        shield.rotation_euler.y = math.radians(35)
        head.rotation_euler = (0, 0, 0)
    else:  # stunned: slumped forward, helm hanging, sword point down, shield lowered
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.1
        torso.rotation_euler = (math.radians(-8), 0.35, 0)
        arms[1].rotation_euler.y = math.radians(-10)
        sword.rotation_euler.y = math.radians(150)
        arms[0].rotation_euler = (0, 0.3, 0)
        shield.rotation_euler.y = -0.1
        head.rotation_euler = (math.radians(15), 0.45, 0)


frames = lp.render("medieval", "enemy", "knight", {"walk": 6, "idle": 1}, pose, radius=R, shadow=lp.args().get("shadow") != "0")
lp.contact_sheet([("medieval", frames, lp.unit_canvas(R)[1])], lp.PREVIEW / "enemy" / "knight.png")
