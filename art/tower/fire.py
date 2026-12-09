"""Last Bastion: tower `fire` (stone age, Feuerkorb). Ring of stacked stones around a dark fire pit with
big chunky emissive flames (orange cones, yellow core), clay fire pots ready at the front right and a
team-blue rag on a stick at the back left. idle: 3 looping frames of flickering flames."""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part, prism

lp.setup()
rng = random.Random(7)

# Stone ring: low base disc, dark pit, two courses of boulders.
part("base", mat("rock"), lambda bm: cyl(bm, 1.6, 0.18, segs=10))
part("pit", mat("dark"), lambda bm: cyl(bm, 1.0, 0.22, segs=10))
n = 9
for i in range(n):
    a = i / n * math.tau
    r = rng.uniform(0.36, 0.42)
    part(f"ring{i}", mat("rock_light" if i % 2 else "rock"),
         lambda bm, r=r: ball(bm, r, M(scale=(1.15, 1.0, 0.75))), loc=(math.cos(a) * 1.22, math.sin(a) * 1.22, 0.3), rot=(0, 0, a))
for i in range(n):
    a = (i + 0.5) / n * math.tau
    if math.sin(a) < -0.3:
        continue  # front stays low so the fire shows
    part(f"top{i}", mat("rock"), lambda bm: ball(bm, 0.3, M(scale=(1.1, 1.0, 0.7))),
         loc=(math.cos(a) * 1.18, math.sin(a) * 1.18, 0.65), rot=(0, 0, a))

# Logs crossed in the pit.
for k, a in enumerate((0.4, 2.0, 3.4)):
    part(f"log{k}", mat("wood_dark"), lambda bm: cyl(bm, 0.13, 1.4, M((0, 0, -0.7))),
         loc=(0, 0, 0.35), rot=(math.pi / 2 - 0.35, 0, a))

# Flames: 3 variants for the idle flicker, only one renders per frame.
fire_m, flame_m = mat("fire", emit=1.0), mat("flame", emit=1.6)
SETS = []
for f in range(3):
    fr = random.Random(100 + f)
    obs = []
    for j, (x, y, r, h) in enumerate([(0, 0.05, 0.62, 2.7), (-0.42, 0.15, 0.45, 1.8), (0.45, 0.05, 0.45, 1.9), (0.0, -0.35, 0.4, 1.5)]):
        hh = h * fr.uniform(0.85, 1.12)
        dx = fr.uniform(-0.1, 0.1)
        obs.append(part(f"fire{f}_{j}", fire_m, lambda bm, r=r, hh=hh: cyl(bm, r, hh, r2=0.0, segs=6),
                        loc=(x, y, 0.3), rot=(0, fr.uniform(-0.15, 0.15), fr.uniform(0, 1))))
        obs[-1].location.x += dx
    obs.append(part(f"core{f}", flame_m, lambda bm, hh=1.5 * fr.uniform(0.85, 1.1): cyl(bm, 0.38, hh, r2=0.0, segs=6),
                    loc=(fr.uniform(-0.08, 0.08), -0.45, 0.3), rot=(0, 0, fr.uniform(0, 1))))
    SETS.append(obs)

# Clay fire pots ready at the front right (round belly, neck, dark mouth).
for k, (x, y, s) in enumerate([(1.05, -1.05, 1.2), (1.4, -0.5, 1.05), (0.55, -1.38, 1.05)]):
    part(f"pot{k}", mat("terracotta"), lambda bm, s=s: (ball(bm, 0.32 * s, M((0, 0, 0.3 * s)), segs=8),
                                                       cyl(bm, 0.17 * s, 0.22 * s, M((0, 0, 0.52 * s)), r2=0.2 * s)), loc=(x, y, 0.12))
    part(f"potmouth{k}", mat("dark"), lambda bm, s=s: cyl(bm, 0.14 * s, 0.03, M((0, 0, 0.73 * s))), loc=(x, y, 0.12))

# Team-blue rag on a stick, back left.
part("stick", mat("wood"), lambda bm: cyl(bm, 0.08, 2.4), loc=(-1.35, 0.75, 0.3), rot=(0, -0.12, 0))
part("rag", mat("team"), lambda bm: prism(bm, 0.6, 0.08, 0.75, M(rot=(0, 1.9, 0))), loc=(-1.42, 0.65, 2.25))


def pose(state, i, n):
    for k, obs in enumerate(SETS):
        for o in obs:
            o.hide_render = k != i


frames = lp.render("stone", "tower", "fire", {"idle": 3}, pose)
lp.contact_sheet([("stone", frames, lp.CANVAS["tower"][1])], lp.PREVIEW / "tower" / "fire.png")
