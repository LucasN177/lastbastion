"""Building `palisade` (bastion wall) in three eras: stone log palisade, bronze mud-brick wall, medieval stone wall."""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, part, empty, mat
from mathutils import Vector

TURN = 0.28          # wall turned so its right end goes back: depth shows
ROOT_Y = -1.25       # pull toward the camera so the picture centres on the anchor


def flag(bm, m, length=1.3, height=0.8, tail=0.0):
    """Pennant (tail=0: triangle) or banner, flat in the XZ plane, hanging from the local origin along +X / -Z."""
    if tail:  # banner: rectangle hanging down with a notched tip
        pts = [(-length / 2, 0), (length / 2, 0), (length / 2, -height), (0, -height + tail), (-length / 2, -height)]
    else:
        pts = [(0, 0), (length, -height / 2), (0, -height)]
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-0.04, 0.04) for x, z in pts]
    n = len(pts)
    bm.faces.new(vs[:n][::-1])
    bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))


def root():
    return empty("root", loc=(-0.45, ROOT_Y, 0), rot=(0, 0, TURN))


def pennant(r, x, y, z, pole=1.6):
    part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.07, pole, M((x, y, z))), parent=r)
    part("pennant", mat("team"), lambda bm: flag(bm, M((x + 0.05, y, z + pole - 0.05)), 1.5, 0.9), parent=r)


def stone():
    r = root()
    logs = [x for x in [-3.7 + i * 0.616 for i in range(13)] if abs(x) > 0.9]

    def wall(bm):
        for k, x in enumerate(logs):
            h = 2.9 + 0.35 * ((k * 7) % 3) / 2
            cyl(bm, 0.33, h, M((x, 0, 0)))
            cyl(bm, 0.33, 0.7, M((x, 0, h)), r2=0.02)
        for x in (-0.95, 0.95):  # tall gate posts
            cyl(bm, 0.4, 3.9, M((x, 0, 0)))
            cyl(bm, 0.4, 0.6, M((x, 0, 3.9)), r2=0.03)
        cyl(bm, 0.2, 2.6, M((-1.3, -0.1, 3.4), (0, math.pi / 2, 0)))  # lintel

    part("wall", mat("bark"), wall, parent=r)
    part("rails", mat("wood_dark"), lambda bm: [cyl(bm, 0.12, 7.9, M((-3.95, -0.32, z), (0, math.pi / 2, 0)))
                                                for z in (0.8, 2.2)], parent=r)

    def gate(bm):  # closed gate of lashed poles, X-brace
        for k in range(5):
            cyl(bm, 0.13, 2.6 + 0.15 * (k % 2), M((-0.56 + k * 0.28, 0.05, 0)))
        box(bm, (1.6, 0.14, 0.18), M((0, -0.12, 0.45)))
        box(bm, (1.6, 0.14, 0.18), M((0, -0.12, 2.05)))
        box(bm, (2.1, 0.12, 0.16), M((0, -0.2, 0.55), (0, -0.85, 0)))

    part("gate", mat("wood"), gate, parent=r)
    part("lashing", mat("rope"), lambda bm: [cyl(bm, 0.36, 0.14, M((x, -0.06, z)), segs=6)
                                             for x in logs + [-0.95, 0.95] for z in (0.8, 2.2) if abs(x) > 3.5 or abs(x) < 1]
                                            + [cyl(bm, 0.44, 0.16, M((x, 0, 3.3))) for x in (-0.95, 0.95)], parent=r)
    pennant(r, -0.95, 0, 4.3, 1.5)


def bronze():
    r = root()
    L, D, H = 7.7, 1.1, 2.5

    def wall(bm):
        box(bm, (L, D, H))
        for x in (-L / 2 + 0.3, L / 2 - 0.3):  # end pilasters
            box(bm, (0.8, D + 0.3, H + 0.3), M((x, 0, 0)))
        box(bm, (2.2, D + 0.4, H + 0.6), M((0, 0, 0)))  # gate block
        n = 9
        for i in range(n):  # stepped merlons
            x = -L / 2 + 0.45 + i * (L - 0.9) / (n - 1)
            if abs(x) < 1.0:
                continue
            box(bm, (0.55, D * 0.7, 0.35), M((x, 0, H)))
            box(bm, (0.3, D * 0.5, 0.3), M((x, 0, H + 0.35)))
        for x in (-0.7, 0, 0.7):
            box(bm, (0.5, D * 0.9, 0.35), M((x, 0, H + 0.6)))
            box(bm, (0.28, D * 0.6, 0.3), M((x, 0, H + 0.95)))

    part("wall", mat("clay"), wall, parent=r)
    part("glaze", mat("glaze", 0x2A5FB8, rough=0.3), lambda bm: [box(bm, (L - 1.4, 0.1, 0.42), M((0, -D / 2 - 0.02, 1.55))),
                                                                  box(bm, (2.2, 0.1, 0.4), M((0, -D / 2 - 0.22, 2.55)))], parent=r)
    part("door", mat("dark"), lambda bm: box(bm, (1.0, 0.1, 1.7), M((0, -D / 2 - 0.2, 0))), parent=r)
    part("lintel", mat("wood"), lambda bm: box(bm, (1.4, 0.16, 0.2), M((0, -D / 2 - 0.24, 1.7))), parent=r)
    part("rosettes", mat("gold"), lambda bm: [cyl(bm, 0.12, 0.05, M((x, -D / 2 - 0.27, 2.75), (math.pi / 2, 0, 0)), segs=8)
                                              for x in (-0.7, 0, 0.7)], parent=r)
    pennant(r, -L / 2 + 0.3, 0, H + 0.3, 1.8)


def medieval():
    r = root()
    L, D, H = 7.7, 1.0, 2.3

    def wall(bm):
        box(bm, (L, D + 0.3, 0.4), M((0, 0, 0)))  # plinth
        box(bm, (L, D, H))
        n = 11
        for i in range(n):
            x = -L / 2 + 0.25 + i * (L - 0.5) / (n - 1)
            if abs(x) > 1.4:
                box(bm, (0.42, D * 0.9, 0.45), M((x, 0, H)))
        box(bm, (2.4, 1.9, 3.3), M((0, 0, 0)))  # gate tower
        box(bm, (2.7, 2.2, 0.22), M((0, 0, 3.3)))
        for x, y in [(sx * 1.1, sy * 0.88) for sx in (-1, 0, 1) for sy in (-1, 1)] + [(-1.1, 0), (1.1, 0)]:
            box(bm, (0.42, 0.42, 0.45), M((x, y, 3.52)))

    part("wall", mat("stone"), wall, parent=r)
    part("coping", mat("stone_dark"), lambda bm: box(bm, (L, D + 0.15, 0.12), M((0, 0, H - 0.12))), parent=r)
    part("gate", mat("dark"), lambda bm: box(bm, (1.1, 0.1, 1.5), M((0, -0.96, 0))), parent=r)
    part("portcullis", mat("iron"), lambda bm: [box(bm, (0.08, 0.06, 1.5), M((x, -1.02, 0))) for x in (-0.35, 0, 0.35)]
                                               + [box(bm, (1.1, 0.06, 0.08), M((0, -1.02, z))) for z in (0.5, 1.0)], parent=r)
    part("banner", mat("team"), lambda bm: flag(bm, M((0, -0.99, 3.0)), 1.0, 1.15, tail=0.3), parent=r)
    part("emblem", mat("gold"), lambda bm: box(bm, (0.3, 0.06, 0.3), M((0, -1.05, 2.35))), parent=r)
    pennant(r, 0.9, 0.6, 3.7, 1.3)


lp.setup()
sheets = []
for era, build in (("stone", stone), ("bronze", bronze), ("medieval", medieval)):
    lp.clear()
    build()
    f = lp.render(era, "building", "palisade", {"idle": 1}, lambda s, i, n: None)
    sheets.append((era, f, lp.CANVAS["building"][1]))
lp.contact_sheet(sheets, lp.PREVIEW / "building" / "palisade.png")
