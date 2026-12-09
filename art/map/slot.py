"""Last Bastion: map `slot`, the building spot plinth, one per era. Low (top <= 0.3 BU), about 60 game px wide,
anchor = slot centre at the origin. A light top rim with a darker side reads as "build here"; towers (own
~48 px base) stand on it with the rim visible around them.

stone: fieldstone ring around trampled earth · bronze: round mud-brick platform with plaster rim ·
medieval: dressed-stone octagon · gunpowder: earth gun platform with an octagonal oak frame and plank deck ·
industrial: concrete pad with a riveted steel rim.

Run: blender -b --factory-startup --python-exit-code 1 --python art/map/slot.py [-- era=bronze]
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, ball, box, cyl, mat, part

R = 1.8  # outer radius in BU (57.6 game px + outline)


def ring_pts(n, r, phase=0.0):
    return [(r * math.cos(phase + 2 * math.pi * k / n), r * math.sin(phase + 2 * math.pi * k / n), 2 * math.pi * k / n + phase)
            for k in range(n)]


def stone():
    earth = lp.THEME["stone"]["path"]
    part("floor", mat("earth", earth), lambda bm: cyl(bm, R - 0.2, 0.05, segs=14))
    part("floor_dark", mat("earth_dark", lp.THEME["stone"]["path_edge"]), lambda bm: cyl(bm, R - 0.05, 0.03, segs=14))
    rnd = random.Random(3)
    for k, (x, y, a) in enumerate(ring_pts(11, R - 0.32, 0.2)):
        s = rnd.uniform(0.9, 1.1)
        part(f"field{k}", mat("rock_light" if k % 2 else "rock"),
             lambda bm, a=a, s=s: ball(bm, 0.34 * s, M(rot=(0, 0, a + rnd.uniform(-.4, .4)), scale=(1.15, 0.9, 0.7))),
             loc=(x, y, 0.13))


def bronze():
    part("base", mat("terracotta"), lambda bm: cyl(bm, R, 0.12, segs=16))
    part("course", mat("clay"), lambda bm: cyl(bm, R - 0.06, 0.1, segs=16), loc=(0, 0, 0.12))
    part("rim", mat("plaster"), lambda bm: cyl(bm, R - 0.04, 0.05, segs=16), loc=(0, 0, 0.22))
    part("floor", mat("floor", 0xA27A4C), lambda bm: cyl(bm, R - 0.38, 0.02, segs=16), loc=(0, 0, 0.26))
    for k, (x, y, a) in enumerate(ring_pts(16, R - 0.01, math.pi / 16)):  # brick joints on the side
        part(f"joint{k}", mat("bronze_dark"), lambda bm, a=a: box(bm, (0.04, 0.06, 0.12), M(rot=(0, 0, a))), loc=(x, y, 0.0))


def medieval():
    ph = math.pi / 8
    part("plinth", mat("stone_dark"), lambda bm: cyl(bm, R / math.cos(ph) * 0.98, 0.16, M(rot=(0, 0, ph)), segs=8))
    part("floor", mat("stone"), lambda bm: cyl(bm, R * 0.8, 0.02, M(rot=(0, 0, ph)), segs=8), loc=(0, 0, 0.16))
    # Coping: eight dressed blocks along the edges, alternating light/mid.
    side = 2 * R * math.tan(ph) * 0.92
    for k, (x, y, a) in enumerate(ring_pts(8, R - 0.16)):
        part(f"cope{k}", mat("rock_light" if k % 2 else "stone"),
             lambda bm, a=a: box(bm, (0.3, side, 0.1), M(rot=(0, 0, a))), loc=(x, y, 0.16))


def gunpowder():
    # Round rammed-earth gun platform with an octagonal oak frame around a plank deck (square read as a crate).
    H, ph = 0.2, math.pi / 8
    part("earth", mat("earth", lp.THEME["gunpowder"]["path_edge"]), lambda bm: cyl(bm, R, H - 0.06, r2=R - 0.12, segs=16))
    n, w = 6, 2.4 / 6
    for k in range(n):  # deck planks along X, cut to the octagon by the frame on top
        y = -1.2 + w * (k + 0.5)
        length = 2 * math.sqrt(max(0.0, 1.35 ** 2 - y * y))
        part(f"plank{k}", mat("wood") if k % 2 else mat("plank", 0x9C7448),
             lambda bm, length=length: box(bm, (length, w - 0.05, 0.04)), loc=(0, y, H - 0.08))
    side = 2 * (R - 0.2) * math.tan(ph)
    for k, (x, y, a) in enumerate(ring_pts(8, R - 0.2)):
        part(f"beam{k}", mat("oak"), lambda bm, a=a: box(bm, (0.3, side + 0.12, 0.12), M(rot=(0, 0, a))), loc=(x, y, H - 0.06))
    for k, (x, y, a) in enumerate(ring_pts(8, (R - 0.2) / math.cos(ph), ph)):
        part(f"peg{k}", mat("brass", metal=0.3, rough=0.5), lambda bm: cyl(bm, 0.07, 0.03, segs=6), loc=(x, y, H + 0.06))


def industrial():
    # Steel band around the edge (top visible as a ring), concrete pad raised inside it.
    part("rim", mat("steel", metal=0.4, rough=0.45), lambda bm: cyl(bm, R, 0.16, segs=20))
    part("pad", mat("concrete"), lambda bm: cyl(bm, R - 0.24, 0.2, segs=20))
    part("inset", mat("concrete_worn", 0x7E7A72), lambda bm: cyl(bm, R - 0.6, 0.02, segs=20), loc=(0, 0, 0.2))
    for k, (x, y, a) in enumerate(ring_pts(12, R - 0.12)):
        part(f"rivet{k}", mat("soot"), lambda bm: cyl(bm, 0.06, 0.04, segs=6), loc=(x, y, 0.16))


BUILD = {"stone": stone, "bronze": bronze, "medieval": medieval, "gunpowder": gunpowder, "industrial": industrial}

lp.setup()
eras = [lp.args()["era"]] if "era" in lp.args() else lp.MAP_ERAS
for era in eras:
    lp.clear()
    BUILD[era]()
    frames = lp.render(era, "map", "slot", {"idle": 1}, lambda s, i, n: None, kind="slot")
    lp.contact_sheet([(era, frames, lp.CANVAS["slot"][1])], lp.PREVIEW / "map" / f"slot-{era}.png")
