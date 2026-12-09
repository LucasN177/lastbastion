"""Stone age armoured enemy `shieldbearer` (Schildträger): stocky warrior in an olive tunic behind a big oval hide
shield (warm brown hide, dark wooden rim, chunky ochre-red painted disc) held forward on the walking side. Dark-haired
head above the rim, striding legs below the shield. States: walk 6 (advance, shield bobbing), idle 1 (stunned:
shield lowered, slumped)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part
from mathutils import Vector

lp.setup()

SKIN = mat("skin", 0xA8703F)
TUNIC = mat("tunic", 0x84825A)    # config colour: olive-khaki body
LEGWRAP = mat("legwrap", 0x5E4A30)
HAIR = mat("hair", 0x2A1E14)
HIDE = mat("shield", 0x8C7048)    # code graphic 0x6d5a3a, a touch lighter so the light side still reads
RIM = mat("rim", 0x34220F)        # dark wood rim (code outline 0x3a2a1c)
PAINT = mat("paint", 0xB8452A)    # ochre-red painted mark

HIP = 0.95
root = empty("root", rot=(0, 0, math.radians(-12)))
root.scale = (1.42, 1.42, 1.42)
body = empty("body", parent=root, loc=(0, 0, HIP))

legs = []
for k, y in enumerate((-0.2, 0.2)):
    leg = empty(f"leg{k}", parent=body, loc=(0, y, 0))
    part(f"thigh{k}", TUNIC, lambda bm: cyl(bm, 0.19, 0.4, M((0, 0, -0.4)), r2=0.22, segs=6), parent=leg)
    part(f"shin{k}", LEGWRAP, lambda bm: cyl(bm, 0.16, HIP - 0.3, M((0, 0, -HIP + 0.08)), r2=0.17, segs=6), parent=leg)
    part(f"foot{k}", SKIN, lambda bm: box(bm, (0.36, 0.2, 0.14), M((0.08, 0, -HIP))), parent=leg)
    legs.append(leg)

# upright, slightly leaning torso; big head with dark hair
torso = empty("torso", parent=body, rot=(0, 0.2, 0))
part("chest", TUNIC, lambda bm: cyl(bm, 0.42, 0.85, M((0, 0, -0.15), scale=(0.85, 1, 1)), r2=0.48, segs=6), parent=torso)
head = empty("head", parent=torso, loc=(0.08, 0, 0.98))
part("face", SKIN, lambda bm: ball(bm, 0.3), parent=head)
part("nose", SKIN, lambda bm: box(bm, (0.12, 0.1, 0.1), M((0.3, 0, -0.06))), parent=head)
part("hair", HAIR, lambda bm: (ball(bm, 0.33, M((-0.16, 0, 0.18), scale=(0.9, 1.05, 0.68))),
                               box(bm, (0.18, 0.34, 0.34), M((-0.28, 0, -0.3)))), parent=head)

# arm on the far side reaches the shield; near-side arm is hidden behind it anyway
arm = empty("arm", parent=torso, loc=(0, 0.38, 0.55), rot=(0, math.radians(-75), 0))
part("limb", SKIN, lambda bm: cyl(bm, 0.12, 0.6, M((0, 0, -0.6)), r2=0.14, segs=6), parent=arm)

# the shield: tall oval hide panel with a rounded top, dark rim, big painted disc; front faces +X
SW, SH = 1.08, 1.75   # width (Y) and height (Z) in BU
shield = empty("shield", parent=body)


def oval(bm, w, h, t, x0=0.0, n=14):
    """Oval panel (ellipse w x h in the YZ plane, bottom at z = 0), thickness t along X starting at x0."""
    pts = [(w / 2 * math.sin(a), h / 2 - h / 2 * math.cos(a)) for a in (i / n * math.tau for i in range(n))]
    # flatten the lower sides a bit: more board than egg, top stays round
    pts = [(y * (1.08 if z < h / 2 else 1.0), z) for y, z in pts]
    vs = [bm.verts.new(Vector((x, y, z))) for x in (x0, x0 + t) for y, z in pts]
    bm.faces.new(vs[:n][::-1])
    bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))


part("rim", RIM, lambda bm: oval(bm, SW, SH, 0.1, x0=-0.05), parent=shield)
part("hide", HIDE, lambda bm: oval(bm, SW - 0.2, SH - 0.2, 0.1, x0=0.0), parent=shield, loc=(0, 0, 0.1))
part("mark", PAINT, lambda bm: cyl(bm, 0.34, 0.06, M((0.08, 0, SH * 0.57), rot=(0, math.pi / 2, 0)), segs=10),
     parent=shield)

SHIELD_LOC = Vector((0.47, -0.26, -HIP + 0.62))
SHIELD_ROT_Z = math.radians(-50)


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        s = math.sin(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.44 * s, -0.44 * s
        body.location.z = HIP - 0.06 * abs(math.cos(t))
        torso.rotation_euler = (0, 0.2, 0)
        shield.location = SHIELD_LOC + Vector((0, 0, 0.05 * math.cos(2 * t)))
        shield.rotation_euler = (0.04 * s, -0.04, SHIELD_ROT_Z)
        head.rotation_euler = (0, 0, 0)
    else:  # stunned: shield sagging and tipped away, warrior slumped, head hanging
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.1
        torso.rotation_euler = (math.radians(-10), 0.3, 0)
        shield.location = SHIELD_LOC + Vector((0.1, -0.05, -0.25))
        shield.rotation_euler = (math.radians(-6), math.radians(-10), SHIELD_ROT_Z)
        head.rotation_euler = (math.radians(18), 0.45, 0)


frames = lp.render("stone", "enemy", "shieldbearer", {"walk": 6, "idle": 1}, pose, radius=16)
lp.contact_sheet([("stone", frames, lp.unit_canvas(16)[1])], lp.PREVIEW / "enemy" / "shieldbearer.png")
