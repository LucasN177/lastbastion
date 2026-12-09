"""Stone age swarm enemy `rats` (Ratten): one unit = a cluster of 2 scurrying rats, one ahead and nearer
the camera. Dark grey-brown fur, chunky pointed snouts, big round pinkish ears, short thick tapered tails
with pink tips. States: walk 6 (fast scurry, the two rats out of phase), idle 1 (stunned: sitting up)."""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, empty, mat, part

lp.setup()

FUR = mat("fur", 0x5A4E44)       # code colour
BACK = mat("back", 0x463C34)     # darker back
BELLY = mat("belly", 0x8A7C6C)   # lighter snout/belly
PINK = mat("pink", 0xC98A80)     # ears, tail tip, feet
DARK = mat("dark")               # nose, eyes

X = (0, math.pi / 2, 0)          # turns a +Z cylinder toward +X
NX = (0, -math.pi / 2, 0)        # toward -X
HIP = 0.19


def rat(name, loc, s):
    root = empty(name, loc=loc, rot=(0, 0, math.radians(-12)))
    body = empty(name + "_body", parent=root, loc=(0, 0, HIP * s))
    part(name + "_torso", FUR, lambda bm: ball(bm, 0.5 * s, M((0, 0, 0.02 * s), scale=(0.54, 0.4, 0.42))), parent=body)
    part(name + "_back", BACK, lambda bm: ball(bm, 0.5 * s, M((-0.04 * s, 0, 0.09 * s), scale=(0.44, 0.3, 0.3))), parent=body)
    head = empty(name + "_head", parent=body, loc=(0.21 * s, 0, 0.06 * s))
    part(name + "_skull", FUR, lambda bm: ball(bm, 0.16 * s, M((0, 0, 0.02 * s), scale=(1.1, 1.0, 0.95))), parent=head)
    part(name + "_snout", BELLY, lambda bm: cyl(bm, 0.12 * s, 0.24 * s, M((0.06 * s, 0, -0.03 * s), rot=X), r2=0.02 * s, segs=5), parent=head)
    part(name + "_nose", DARK, lambda bm: ball(bm, 0.045 * s, M((0.3 * s, 0, -0.03 * s))), parent=head)
    # big round ears: flat discs facing the camera-ish, pink
    part(name + "_ears", PINK, lambda bm: [cyl(bm, 0.085 * s, 0.035 * s, M((-0.07 * s, y * s, 0.17 * s), rot=(math.pi / 4 + 0.4 * (1 if y > 0 else -1), 0, 0)), segs=7)
                                         for y in (-0.12, 0.12)], parent=head)
    part(name + "_eye", DARK, lambda bm: ball(bm, 0.03 * s, M((0.08 * s, -0.1 * s, 0.06 * s))), parent=head)
    # short, thick, tapered tail, slightly raised, pink tip
    tail = empty(name + "_tail", parent=body, loc=(-0.24 * s, 0, 0.02 * s))
    part(name + "_tailb", FUR, lambda bm: cyl(bm, 0.065 * s, 0.18 * s, M(rot=NX), r2=0.045 * s, segs=5), parent=tail)
    part(name + "_tailt", PINK, lambda bm: cyl(bm, 0.048 * s, 0.14 * s, M((-0.17 * s, 0, 0), rot=NX), r2=0.02 * s, segs=5), parent=tail)
    legs = []
    for k, (x, y) in enumerate(((0.15, -0.1), (0.15, 0.1), (-0.15, -0.1), (-0.15, 0.1))):
        leg = empty(f"{name}_leg{k}", parent=body, loc=(x * s, y * s, -0.03 * s))
        L = HIP * s - 0.03 * s
        part(f"{name}_limb{k}", FUR, lambda bm: cyl(bm, 0.05 * s, L, M((0, 0, -L)), r2=0.045 * s, segs=5), parent=leg)
        part(f"{name}_paw{k}", BACK, lambda bm: box(bm, (0.1 * s, 0.08 * s, 0.04 * s), M((0.03 * s, 0, -L))), parent=leg)
        legs.append(leg)
    return dict(body=body, head=head, tail=tail, legs=legs, s=s)


rats = [rat("ratA", (0.14, -0.14, 0), 0.92),   # ahead, nearer the camera
        rat("ratB", (-0.17, 0.22, 0), 0.85)]  # behind, offset back
PHASE = (0.0, math.pi, math.pi, 0.0)          # trot: diagonal pairs


def pose(state, i, n):
    t = i / n * math.tau
    for k, r in enumerate(rats):
        s, off = r["s"], k * 2.1  # second rat out of phase
        b = r["body"]
        if state == "walk":
            for leg, p in zip(r["legs"], PHASE):
                leg.rotation_euler = (0, 0.8 * math.sin(t + off + p), 0)
            b.location.z = HIP * s + 0.035 * s * abs(math.sin(t + off))
            b.rotation_euler = (0, 0.08 * math.sin(t + off), 0)
            r["head"].rotation_euler = (0, 0.05 * math.cos(t + off), 0)
            r["tail"].rotation_euler = (0, 0.35, 0.35 * math.sin(t + off))
        else:  # stunned: sitting up on the haunches, front paws dangling, head tilted, tail flat
            for leg, ang in zip(r["legs"], (-0.9, -0.9, 0.9, 0.9)):
                leg.rotation_euler = (0, ang * (0.3 if ang > 0 else 1), 0)
            b.location.z = HIP * s + 0.06 * s
            b.rotation_euler = (0.12 * (1 if k else -1), -0.55, 0)
            r["head"].rotation_euler = (0.35 * (1 if k else -1), 0.45, 0)
            r["tail"].rotation_euler = (0, 0.6, 0.3)


frames = lp.render("stone", "enemy", "rats", {"walk": 6, "idle": 1}, pose, radius=8)
lp.contact_sheet([("stone", frames, lp.unit_canvas(8)[1])], lp.PREVIEW / "enemy" / "rats.png")
