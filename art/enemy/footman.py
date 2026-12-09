"""Middle ages basic enemy `footman` (Fußsoldat): plain foot soldier in a broad-brimmed iron kettle hat,
grey mail shirt under a red tabard with an ochre belt, leather boots, a red heater shield with an ochre
chevron on the near arm and an iron-tipped spear. States: walk 6, idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part, prism

lp.setup()

MAIL = mat("mail", 0x8C8C9C, metal=0.3, rough=0.6)   # code colour
IRON = mat("iron_hat", 0x5C5C66, metal=0.5, rough=0.45)  # helmet colour of the code graphic
STEEL = mat("steel", metal=0.5, rough=0.4)
RED = mat("red")
GOLD = mat("gold", 0xC89A3A)  # ochre heraldry
SKIN = mat("skin")
LEATHER = mat("leather")
WOOD = mat("wood")

HIP = 0.95
root = empty("root", rot=(0, 0, math.radians(-18)))
root.scale = (1.0, 1.15, 1.0)  # chunky: fill the hit circle
body = empty("body", parent=root, loc=(0, 0, HIP))

# legs: mail chausses, leather boots
legs = []
for k, y in enumerate((-0.2, 0.2)):
    leg = empty(f"leg{k}", parent=body, loc=(0, y, 0))
    part(f"thigh{k}", MAIL, lambda bm: cyl(bm, 0.15, 0.5, M((0, 0, -0.5)), r2=0.18, segs=6), parent=leg)
    part(f"boot{k}", LEATHER, lambda bm: (cyl(bm, 0.15, 0.45, M((0, 0, -HIP + 0.05)), r2=0.17, segs=6),
                                          box(bm, (0.42, 0.22, 0.14), M((0.08, 0, -HIP)))), parent=leg)
    legs.append(leg)

# torso: mail shirt, red tabard over it with ochre belt, mail skirt below
torso = empty("torso", parent=body)
part("mail", MAIL, lambda bm: (cyl(bm, 0.4, 0.95, M((0, 0, 0.0), scale=(0.85, 1, 1)), r2=0.48, segs=6),
                               cyl(bm, 0.42, 0.4, M((0, 0, -0.42), scale=(0.85, 1, 1)), r2=0.4, segs=6)), parent=torso)
part("tabard", RED, lambda bm: (cyl(bm, 0.43, 0.82, M((0, 0, 0.05), scale=(0.88, 0.82, 1)), r2=0.47, segs=6),
                                box(bm, (0.5, 0.56, 0.5), M((0, 0, -0.45)))), parent=torso)
part("belt", GOLD, lambda bm: cyl(bm, 0.45, 0.12, M((0, 0, 0.0), scale=(0.88, 0.9, 1)), segs=6), parent=torso)
part("collar", MAIL, lambda bm: ball(bm, 0.42, M((0, 0, 0.88), scale=(0.8, 1.05, 0.35))), parent=torso)

# head: face, mail coif, broad iron kettle hat (dome + wide brim: the footman's silhouette cue)
head = empty("head", parent=torso, loc=(0.05, 0, 1.2))
part("face", SKIN, lambda bm: ball(bm, 0.29, M((0.07, 0, -0.02))), parent=head)
part("coif", MAIL, lambda bm: ball(bm, 0.33, M((-0.06, 0, -0.06), scale=(0.95, 1.05, 1.05))), parent=head)
part("hat", IRON, lambda bm: (ball(bm, 0.34, M((0, 0, 0.1), scale=(1, 1, 0.75))),
                              cyl(bm, 0.64, 0.1, M((0, 0, 0.0)), r2=0.54, segs=8)), parent=head)

# arms: far arm (+Y) holds the spear; near arm (-Y) carries the heater shield toward the camera
arms = []
for k, y in enumerate((-0.48, 0.48)):
    arm = empty(f"arm{k}", parent=torso, loc=(0, y, 0.8))
    part(f"limb{k}", MAIL, lambda bm: cyl(bm, 0.14, 0.78, M((0, 0, -0.78)), r2=0.16, segs=6), parent=arm)
    part(f"fist{k}", LEATHER, lambda bm: ball(bm, 0.15, M((0, 0, -0.85))), parent=arm)
    arms.append(arm)
spear = empty("spear", parent=arms[1], loc=(0, 0, -0.85))
part("shaft", WOOD, lambda bm: cyl(bm, 0.07, 2.2, M((0, 0, -0.7)), r2=0.06, segs=5), parent=spear)
part("tip", STEEL, lambda bm: cyl(bm, 0.14, 0.5, M((0, 0, 1.48)), r2=0.0, segs=4), parent=spear)

# heater shield in the XZ plane (faces -Y): flat top, pointed bottom; ochre chevron on its face
shield = empty("shield", parent=arms[0], loc=(0.1, -0.24, -0.35))
part("board", RED, lambda bm: (box(bm, (1.1, 0.1, 0.55), M((0, 0, 0.0))),
                               prism(bm, 1.1, 0.1, 0.7, M((0, 0, 0.0), rot=(0, math.pi, 0)))), parent=shield)
part("chevron", GOLD, lambda bm: (box(bm, (0.16, 0.06, 0.45), M((-0.3, -0.06, -0.22), rot=(0, 0.8, 0))),
                                  box(bm, (0.16, 0.06, 0.45), M((0.3, -0.06, -0.22), rot=(0, -0.8, 0)))), parent=shield)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":  # steady march: stride, shield up, spear sloped forward
        s = math.sin(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.5 * s, -0.5 * s
        body.location.z = HIP - 0.07 * abs(math.cos(t))
        torso.rotation_euler = (0, 0.06, 0)
        arms[1].rotation_euler.y = math.radians(-45) + 0.1 * s
        spear.rotation_euler.y = math.radians(55) - 0.1 * s
        arms[0].rotation_euler = (0, math.radians(-50) - 0.08 * s, 0)
        shield.rotation_euler.y = math.radians(50)
        head.rotation_euler = (0, -0.2, 0)  # hat tipped back so the face shows
    else:  # stunned: slumped, hat tipped, spear and shield hanging
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.08
        torso.rotation_euler = (math.radians(-10), 0.35, 0)
        arms[1].rotation_euler.y = math.radians(-15)
        spear.rotation_euler.y = math.radians(-25)
        arms[0].rotation_euler = (0, 0.25, 0)
        shield.rotation_euler.y = 0
        head.rotation_euler = (math.radians(15), 0.45, 0)


frames = lp.render("medieval", "enemy", "footman", {"walk": 6, "idle": 1}, pose, radius=15, shadow=lp.args().get("shadow") != "0")
lp.contact_sheet([("medieval", frames, lp.unit_canvas(15)[1])], lp.PREVIEW / "enemy" / "footman.png")
