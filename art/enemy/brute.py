"""Stone age heavy enemy `brute` (Keulenträger): towering caveman, barrel chest out, big bearded head with a heavy
brow, thick legs in a wide stance, fur ruff on the shoulders only, giant knobbly club raised up and forward in the
near hand. States: walk 6 (heavy lumbering stride), idle 1 (stunned)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

SKIN = mat("skin", 0xA86A42)      # weathered tan body
FACE = mat("face", 0xC99063)      # lighter face so the head reads at 1x
HIDE = mat("hide", 0x6D4C41)      # code colour: loincloth, belly band
CLOAK = mat("cloak", 0x553925)    # dark brown fur ruff
HAIR = mat("hair", 0x2A1A0E)
CLUB = mat("wood", 0x5D3A1A)      # dark wood
KNOB = mat("knob", 0xC8A26C)      # pale knots

HIP = 1.25
root = empty("root", rot=(0, 0, math.radians(-18)))
body = empty("body", parent=root, loc=(0, 0, HIP))

# thick legs, wide stance (splayed outward), big feet
legs = []
for k, y in enumerate((-0.5, 0.5)):
    leg = empty(f"leg{k}", parent=body, loc=(-0.3 if y < 0 else 0.3, y, 0))  # far leg forward: with the -18 deg turn both legs show apart
    splay = empty(f"splay{k}", parent=leg, rot=(0.22 * (1 if y > 0 else -1), 0, 0))
    part(f"shin{k}", SKIN, lambda bm: cyl(bm, 0.27, HIP + 0.05, M((0, 0, -HIP - 0.05)), r2=0.36, segs=6), parent=splay)
    part(f"foot{k}", HIDE, lambda bm: (box(bm, (0.64, 0.42, 0.24), M((0.12, 0, -HIP - 0.05))),
                                       cyl(bm, 0.32, 0.45, M((0, 0, -HIP + 0.1)), r2=0.34, segs=6)), parent=splay)  # hide wraps
    legs.append(leg)

# barrel torso, chest pushed out, short hide loincloth so the legs show
torso = empty("torso", parent=body, rot=(0, -0.08, 0))
part("chest", SKIN, lambda bm: (cyl(bm, 0.6, 1.5, M((0.06, 0, 0.05), scale=(1.0, 1.1, 1)), r2=0.88, segs=7),
                                ball(bm, 0.5, M((0.32, 0, 1.15), scale=(0.9, 1.4, 0.7)))), parent=torso)
part("loin", HIDE, lambda bm: (cyl(bm, 0.64, 0.5, M((0, 0, -0.25), scale=(1.0, 1.05, 1)), r2=0.6, segs=7),
                               box(bm, (0.12, 0.45, 0.35), M((0.6, 0, -0.45)))), parent=torso)
# fur ruff over the shoulders only
part("cloak", CLOAK, lambda bm: (ball(bm, 0.62, M((-0.08, 0, 1.55), scale=(0.8, 1.75, 0.55))),
                                 *[cyl(bm, 0.16, 0.38, M((-0.3, 0.45 * a, 1.35), rot=(0, math.pi, 0)), r2=0, segs=4)
                                   for a in (-1, 0, 1)]), parent=torso)

# big head: light face toward the viewer, heavy dark brow, wild hair and a full beard
head = empty("head", parent=torso, loc=(0.25, 0, 1.95), rot=(0, 0, math.radians(-12)))
part("face", FACE, lambda bm: (ball(bm, 0.5, M((0.07, 0, 0.0), scale=(1, 0.95, 1.05))),
                               box(bm, (0.16, 0.16, 0.18), M((0.48, 0, -0.08)))), parent=head)
part("hair", HAIR, lambda bm: (box(bm, (0.22, 0.66, 0.16), M((0.38, 0, 0.1))),                      # brow
                               ball(bm, 0.38, M((-0.34, 0, 0.18), scale=(1.0, 1.1, 0.8))),         # mop
                               ball(bm, 0.28, M((-0.45, 0, -0.12))),
                               *[cyl(bm, 0.14, 0.36, M((-0.3 + 0.17 * a, 0.25 * b, 0.45), rot=(0.6 * b, -0.6 + 0.3 * a, 0)), r2=0, segs=4)
                                 for a in (-1, 1) for b in (-1, 1)],
                               ball(bm, 0.3, M((0.3, 0, -0.42), scale=(0.7, 1.1, 0.9))),          # beard
                               cyl(bm, 0.2, 0.3, M((0.3, 0, -0.64), rot=(0, math.pi, 0)), r2=0, segs=5)), parent=head)

# arms: huge; far arm swings, near arm holds the club raised up and forward
arms = []
for k, y in enumerate((-0.95, 0.95)):
    arm = empty(f"arm{k}", parent=torso, loc=(0, y, 1.45))
    part(f"limb{k}", SKIN, lambda bm: (ball(bm, 0.36, M((0, 0, -0.05))),
                                      cyl(bm, 0.3, 1.1, M((0, 0, -1.15)), r2=0.3, segs=6)), parent=arm)
    part(f"fist{k}", SKIN, lambda bm: ball(bm, 0.28, M((0, 0, -1.2))), parent=arm)
    arms.append(arm)

# club: pivot at the near fist, axis +Z = toward the head of the club
club = empty("club", parent=arms[0], loc=(0, 0, -1.2))
club.scale = (1.05, 1.05, 1.05)
part("handle", CLUB, lambda bm: cyl(bm, 0.11, 1.0, M((0, 0, -0.25)), r2=0.15, segs=6), parent=club)
part("chead", CLUB, lambda bm: (cyl(bm, 0.18, 0.85, M((0, 0, 0.7)), r2=0.4, segs=7),
                                ball(bm, 0.4, M((0, 0, 1.55), scale=(1, 1, 0.75)))), parent=club)
part("knobs", KNOB, lambda bm: [ball(bm, 0.12, M((0.37 * math.cos(a), 0.36 * math.sin(a), z)))
                               for z, off in ((1.05, 0), (1.42, 0.6)) for a in (off + j * math.tau / 5 for j in range(5))]
     + [ball(bm, 0.15, M((0, 0, 1.85)))], parent=club)

ARM_UP = math.radians(-85)   # near arm forward, fist at shoulder height in front of the chest
CLUB_UP = math.radians(113)  # club relative to the arm: up and forward, ~30 deg from vertical, head above and in front of his head


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        s, c = math.sin(t), math.cos(t)
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.25 * s, -0.25 * s
        body.location.z = HIP - 0.1 * abs(c)                 # heavy drop on each step
        body.rotation_euler = (0.07 * s, 0, 0)               # sway onto the planted leg
        torso.rotation_euler = (0.04 * s, -0.08, 0.08 * s)
        head.rotation_euler = (-0.05 * s, 0, math.radians(-12))
        arms[1].rotation_euler = (0.2, -0.35 * s, 0)
        arms[0].rotation_euler = (0.25, ARM_UP + 0.08 * s, 0)  # x > 0: fist pulled in, club not toward the camera
        club.rotation_euler = (-0.45, CLUB_UP - 0.08 * c, 0)     # club bobs with the stride
    else:  # stunned: slumped forward, head hanging, club lowered toward the ground in front
        legs[0].rotation_euler.y, legs[1].rotation_euler.y = 0.15, -0.15
        body.location.z = HIP - 0.15
        body.rotation_euler = (0, 0, 0)
        torso.rotation_euler = (math.radians(-8), 0.4, 0)
        head.rotation_euler = (math.radians(14), 0.45, math.radians(-12))
        arms[1].rotation_euler = (0.2, -0.3, 0)
        arms[0].rotation_euler = (0.2, math.radians(-15), 0)
        club.rotation_euler = (0, math.radians(150), 0)


# unit canvas widened to the right: the raised club casts a long shadow (anchor and height as unit_canvas(20))
CANVAS, ANCHOR = (320, 240), lp.unit_canvas(20)[1]
frames = lp.render("stone", "enemy", "brute", {"walk": 6, "idle": 1}, pose, canvas=CANVAS, anchor=ANCHOR, radius=20)
lp.contact_sheet([("stone", frames, ANCHOR)], lp.PREVIEW / "enemy" / "brute.png")
