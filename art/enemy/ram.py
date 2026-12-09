"""Medieval heavy enemy `ram` (Rammbock): a covered battering ram rolling right. Wooden chassis on four
chunky solid wheels (iron cross bands show the turn), a steep A-frame roof of dark planks with hide
patches, and under it a massive log that sticks out front with a big iron ram head (curled horns).
Two pushers' legs shuffle underneath. States: walk 4 (wheels turn 22.5 deg per frame = 1/4 of the
90 deg cross symmetry, log swings, cart rocks), idle 1 (stunned: stopped, tilted, log hanging still)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part, prism

lp.setup()

ROOF = mat("roof", 0x6D4C41)        # config colour
PLANK = mat("plank", 0x4E342A)      # darker roof battens
HIDE = mat("hide", "hide")
HIDE2 = mat("hide2", 0xB58E62)
FRAME = mat("frame", 0x8D6236)      # code log colour
LOG = mat("log", 0x9A6B3C)
LOGEND = mat("logend", 0xC89A60)
WHEEL = mat("wheel", 0x4A3220)
IRON = mat("iron", 0x5C5C66)        # code ram-head colour
BAND = mat("band", "iron")
LEG = mat("leg", "leather")
BOOT = mat("boot", 0x2A1E14)

X = (0, math.pi / 2, 0)    # +Z cylinder -> +X
Y = (math.pi / 2, 0, 0)    # +Z cylinder -> -Y
root = empty("root", rot=(0, 0, math.radians(-10)))
root.scale = (0.93, 0.93, 0.93)

# ---------------------------------------------------------------- body (rocks on its wheels)
AX = 0.46                  # axle height = wheel radius
body = empty("body", parent=root, loc=(-0.35, 0, AX))
part("chassis", FRAME, lambda bm: (box(bm, (2.2, 0.18, 0.2), M((0, -0.62, 0.05))),
                                   box(bm, (2.2, 0.18, 0.2), M((0, 0.62, 0.05))),
                                   box(bm, (0.2, 1.4, 0.16), M((1.0, 0, 0.08))),
                                   box(bm, (0.2, 1.4, 0.16), M((-1.0, 0, 0.08)))), parent=body)
part("posts", FRAME, lambda bm: [box(bm, (0.16, 0.16, 0.5), M((x, y, 0.2))) for x in (-0.9, 0.9) for y in (-0.6, 0.6)], parent=body)

# steep A-frame roof, ridge along Y so the side view is the code graphic's triangle
RB, RW, RH, RD = 0.62, 2.2, 2.05, 1.4
part("roof", ROOF, lambda bm: prism(bm, RW, RD, RH, M((0, 0, RB))), parent=body)
SLOPE = math.atan2(RH, RW / 2)


def battens(bm):
    # dark planks across both slopes, standing proud of the slope faces
    for s in (-1, 1):
        for k in (0.22, 0.52, 0.8):
            x, z = s * RW / 2 * (1 - k), RB + RH * k
            box(bm, (0.12, RD + 0.08, 0.1), M((x, 0, z - 0.05), rot=(0, -s * (math.pi / 2 - SLOPE), 0)))
    box(bm, (0.26, RD + 0.12, 0.16), M((0, 0, RB + RH - 0.12)))  # ridge beam


part("battens", PLANK, battens, parent=body)
# hide patches pinned on the front gable (y = -RD/2) and on the slopes
FY = -RD / 2 - 0.03
part("hides", HIDE, lambda bm: (box(bm, (0.6, 0.06, 0.5), M((-0.4, FY, RB + 0.3), rot=(0, 0.2, 0))),
                                box(bm, (0.42, 0.06, 0.4), M((0.15, FY, RB + 0.95), rot=(0, -0.3, 0)))), parent=body)
part("hides2", HIDE2, lambda bm: box(bm, (0.45, 0.06, 0.36), M((0.42, FY, RB + 0.2), rot=(0, 0.15, 0))), parent=body)

# ---------------------------------------------------------------- log + iron ram head (swings on chains)
LZ = 0.98
log = empty("log", parent=body, loc=(0, 0, LZ))
LR = 0.22
part("logm", LOG, lambda bm: cyl(bm, LR, 2.9, M((-0.9, 0, 0), rot=X), segs=7), parent=log)
part("logend", LOGEND, lambda bm: cyl(bm, LR - 0.04, 0.04, M((-0.94, 0, 0), rot=X), segs=7), parent=log)
part("ramhead", IRON, lambda bm: (cyl(bm, 0.36, 0.4, M((1.9, 0, 0), rot=X), r2=0.34, segs=8),      # cap
                                  ball(bm, 0.34, M((2.33, 0, 0.02), scale=(1.0, 0.9, 0.85))),        # skull
                                  ball(bm, 0.19, M((2.15, -0.34, 0.14))),                                # horn curls
                                  ball(bm, 0.19, M((2.15, 0.34, 0.14)))), parent=log)
part("rings", BAND, lambda bm: [cyl(bm, LR + 0.05, 0.1, M((x, 0, 0), rot=X), segs=7) for x in (1.15, 1.6)], parent=log)

# ---------------------------------------------------------------- wheels: solid discs with an iron cross
R = AX
wheels = []
for k, (x, y) in enumerate(((-0.72, -0.74), (0.72, -0.74), (-0.72, 0.74), (0.72, 0.74))):
    w = empty(f"wheel{k}", parent=body, loc=(x, y, 0))
    part(f"disc{k}", WHEEL, lambda bm: cyl(bm, R, 0.2, M((0, 0.1, 0), rot=Y), segs=8), parent=w)
    side = -0.12 if y < 0 else 0.12
    part(f"cross{k}", BAND, lambda bm, s=side: (box(bm, (0.13, 0.06, 2 * R - 0.04), M((0, s, -R + 0.02))),
                                               box(bm, (2 * R - 0.04, 0.06, 0.13), M((0, s, -0.065))),
                                               cyl(bm, 0.11, 0.08, M((0, s + (0.04 if s < 0 else -0.04), 0), rot=Y), segs=6)), parent=w)
    wheels.append(w)

# ---------------------------------------------------------------- pushers' legs under the roof
legs = []
for k, x in enumerate((-0.55, -0.1)):
    for j, (y, ph) in enumerate(((-0.15, 0.0), (0.15, math.pi))):
        leg = empty(f"leg{k}{j}", parent=root, loc=(x, y, 0.62))
        part(f"limb{k}{j}", LEG, lambda bm: cyl(bm, 0.11, 0.56, M((0, 0, -0.6)), r2=0.13, segs=6), parent=leg)
        part(f"boot{k}{j}", BOOT, lambda bm: box(bm, (0.3, 0.18, 0.12), M((0.06, 0, -0.64))), parent=leg)
        legs.append((leg, ph + k * math.pi / 2))


def pose(state, i, n):
    t = i / n * math.tau
    if state == "walk":
        for w in wheels:
            w.rotation_euler = (0, i * math.radians(22.5), 0)   # 4 x 22.5 = 90 deg = cross symmetry: loops
        body.location.z = AX + 0.02 * abs(math.sin(t))
        body.rotation_euler = (0, 0.025 * math.sin(t), 0)
        log.location.x = 0.1 * math.sin(t)
        log.rotation_euler = (0, 0.04 * math.sin(t), 0)
        for leg, ph in legs:
            leg.rotation_euler = (0, 0.45 * math.sin(t + ph), 0)
    else:  # stunned: stopped, cart tilted nose-down, log hanging still
        for w in wheels:
            w.rotation_euler = (0, 0, 0)
        body.location.z = AX
        body.rotation_euler = (math.radians(3), math.radians(5), 0)
        log.location.x = 0
        log.rotation_euler = (0, math.radians(4), 0)
        for leg, ph in legs:
            leg.rotation_euler = (0, 0.15 if ph < 2 else -0.15, 0)


frames = lp.render("medieval", "enemy", "ram", {"walk": 4, "idle": 1}, pose, radius=24)
lp.contact_sheet([("medieval", frames, lp.unit_canvas(24)[1])], lp.PREVIEW / "enemy" / "ram.png")
