"""Building `barracks` in three eras: stone hide tents around a training ground, bronze mud-brick barracks
with round blue shields, medieval stone garrison hall with a big blue banner and heater shields."""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, prism, part, empty, mat
from mathutils import Vector

TURN = 0.28          # turned so the right side goes back: depth shows (as palisade/smithy/market)
ROOT_Y = -1.0        # pull toward the camera so the picture centres on the anchor
GLOW = 1.4


def plate(bm, pts, m, t=0.08):
    """Flat convex polygon (x, z points) in the XZ plane, t thick along Y: flags, banners, shields."""
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-t / 2, t / 2) for x, z in pts]
    n = len(pts)
    bm.faces.new(vs[:n][::-1])
    bm.faces.new(vs[n:])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((vs[i], vs[j], vs[n + j], vs[n + i]))


def root(dy=0.0):
    return empty("root", loc=(-0.2, ROOT_Y + dy, 0), rot=(0, 0, TURN))


def banner(r, x, y, pole, w, h, charge=False):
    """Tall pole with a crossbar and a hanging team-blue banner (swallowtail), optional white cross."""
    part("banner_pole", mat("wood_dark"), lambda bm: [cyl(bm, 0.09, pole, M((x, y, 0))),
                                                      cyl(bm, 0.06, w + 0.3, M((x - 0.15, y - 0.1, pole - 0.15), (0, math.pi / 2, 0)))], parent=r)
    top = pole - 0.15
    part("banner", mat("team"), lambda bm: plate(bm, [(0, 0), (w, 0), (w, -h), (w / 2, -h + 0.45), (0, -h)],
                                                 M((x, y - 0.12, top))), parent=r)
    if charge:
        cx, cz = x + w / 2, top - h / 2 + 0.1
        part("charge", mat("white"), lambda bm: [box(bm, (0.24, 0.1, h * 0.55), M((cx, y - 0.2, cz - h * 0.275))),
                                                 box(bm, (w * 0.62, 0.1, 0.24), M((cx, y - 0.2, cz + 0.05)))], parent=r)


def fire(r, x, y, s=1.0):
    part("logs", mat("wood_dark"), lambda bm: [cyl(bm, 0.11 * s, 0.9 * s, M((x - 0.45 * s * math.cos(a), y - 0.45 * s * math.sin(a), 0.1),
                                                                         (0, math.pi / 2, a)), segs=5) for a in (0.3, 2.4, 4.4)], parent=r)
    part("flame", mat("fire", emit=GLOW), lambda bm: cyl(bm, 0.32 * s, 0.75 * s, M((x, y, 0.1)), r2=0, segs=5), parent=r)
    part("flame_core", mat("flame", emit=GLOW), lambda bm: cyl(bm, 0.17 * s, 0.5 * s, M((x + 0.04, y - 0.15, 0.1)), r2=0, segs=5), parent=r)
    part("ring", mat("rock"), lambda bm: [ball(bm, 0.16, M((x + 0.6 * s * math.cos(a), y + 0.6 * s * math.sin(a), 0.08)))
                                          for a in [k * math.pi / 4 for k in range(8)]], parent=r)


def spear(bm, x, y, lean, length=2.6, tip=0.5, r=0.07):
    """Shaft leaning toward +X by `lean` radians, base on the ground; returns the tip base matrix."""
    m = M((x, y, 0), (0, lean, 0))
    cyl(bm, r, length, m, segs=5)
    return m @ M((0, 0, length))


def stone():
    r = root(0.9)  # wide training ground: push back so it stays on the canvas
    part("ground", mat("dirt", 0x9A7A50), lambda bm: cyl(bm, 3.3, 0.05, M((0.3, -0.2, 0)), segs=8), parent=r)
    # two hide tents at the back (cones with dark door flap and poles poking out)
    tents = ((-2.3, 0.7, 1.5, 2.6), (1.4, 1.5, 1.3, 2.3))
    part("tents", mat("hide"), lambda bm: [cyl(bm, rr, h, M((x, y, 0)), r2=0.05, segs=7) for x, y, rr, h in tents], parent=r)
    part("tent_poles", mat("wood_dark"), lambda bm: [cyl(bm, 0.07, 0.7, M((x + dx, y, h - 0.25), (0, a, 0)), segs=4)
                                                     for x, y, rr, h in tents for dx, a in ((-0.05, -0.4), (0.05, 0.4))], parent=r)
    part("tent_doors", mat("dark"), lambda bm: [plate(bm, [(-0.4 * rr, 0), (0.4 * rr, 0), (0, 0.55 * h)], M((x, y - rr * 0.82, 0), (0, 0, 0)), 0.1)
                                                for x, y, rr, h in tents], parent=r)
    # weapon rack: two forked posts and a bar, clubs and spears leaning on it
    RX, RY = 1.6, -1.2
    part("rack", mat("bark"), lambda bm: [cyl(bm, 0.11, 1.3, M((RX + dx, RY, 0)), segs=5) for dx in (-1.1, 1.1)]
         + [cyl(bm, 0.09, 2.6, M((RX - 1.3, RY, 1.2), (0, math.pi / 2, 0)), segs=5)], parent=r)
    tips = []

    def shafts(bm):
        for dx in (-0.6, 0.0, 0.6):
            tips.append(spear(bm, RX + dx, RY + 0.35, -0.25, 2.3))
    part("spears", mat("wood"), shafts, parent=r)
    part("spear_tips", mat("rock_light"), lambda bm: [cyl(bm, 0.15, 0.5, t, r2=0, segs=4) for t in tips], parent=r)
    part("clubs", mat("wood"), lambda bm: [cyl(bm, 0.1, 1.5, M((RX + dx, RY - 0.25, 0), (0, 0.3, 0)), r2=0.25, segs=6)
                                                for dx in (-0.85, -0.3, 0.75)], parent=r)
    part("club_knobs", mat("wood"), lambda bm: [ball(bm, 0.34, M((RX + dx + 0.45, RY - 0.25, 1.45))) for dx in (-0.85, -0.3, 0.75)], parent=r)
    # small fire in front-left, banner tall between the tents
    fire(r, -0.9, -1.6, 0.8)
    part("stones", mat("rock_light"), lambda bm: [ball(bm, 0.3, M((x, y, 0.15), scale=(1.2, 1, 0.7))) for x, y in ((-2.0, -1.2), (2.9, 0.2))], parent=r)
    banner(r, -0.5, 0.5, 3.7, 1.2, 1.5)


def bronze():
    r = root()
    # flat-roofed mud-brick barracks
    W, D, H, X0, Y0 = 4.6, 2.4, 2.3, -0.8, 0.8
    fy = Y0 - D / 2

    def hall(bm):
        box(bm, (W, D, H), M((X0, Y0, 0)))
        box(bm, (W + 0.4, D + 0.4, 0.3), M((X0, Y0, H)))
        for k in range(5):  # roof beam ends
            box(bm, (0.2, 0.3, 0.2), M((X0 - W / 2 + 0.5 + k * (W - 1) / 4, fy - 0.15, H - 0.25)))
    part("hall", mat("clay"), hall, parent=r)
    part("door", mat("dark"), lambda bm: box(bm, (0.95, 0.1, 1.6), M((X0, fy - 0.03, 0))), parent=r)
    part("lintel", mat("wood"), lambda bm: box(bm, (1.3, 0.16, 0.2), M((X0, fy - 0.06, 1.6))), parent=r)
    # round team-blue shields with bronze rims and bosses either side of the door
    sh = [(X0 - 1.5, 1.2), (X0 + 1.5, 1.2)]
    rot = (math.pi / 2, 0, 0)
    part("shield_rims", mat("bronze", metal=0.4, rough=0.45), lambda bm: [cyl(bm, 0.62, 0.1, M((x, fy - 0.02, z), rot), segs=10) for x, z in sh], parent=r)
    part("shields", mat("team"), lambda bm: [cyl(bm, 0.5, 0.1, M((x, fy - 0.08, z), rot), segs=10) for x, z in sh], parent=r)
    part("bosses", mat("bronze", metal=0.4, rough=0.45), lambda bm: [cyl(bm, 0.16, 0.1, M((x, fy - 0.14, z), rot), segs=6) for x, z in sh], parent=r)
    # spear rack at the right: spears leaning on the wall, bronze tips
    tips = []

    def shafts(bm):
        for dx in (0.0, 0.45, 0.9):
            tips.append(spear(bm, X0 + W / 2 + 0.3 + dx, fy + 0.1, -0.12, 2.8))
    part("spears", mat("wood"), shafts, parent=r)
    part("spear_tips", mat("bronze", metal=0.4, rough=0.45), lambda bm: [cyl(bm, 0.24, 0.7, t, r2=0, segs=4) for t in tips], parent=r)
    part("rack", mat("wood_dark"), lambda bm: box(bm, (1.6, 0.2, 0.18), M((X0 + W / 2 + 0.75, fy - 0.15, 0.7))), parent=r)
    # training dummy in front: post, straw body, crossbar arms, head
    DX, DY = 2.0, -1.4
    part("dummy_post", mat("wood_dark"), lambda bm: [cyl(bm, 0.09, 1.9, M((DX, DY, 0)), segs=5),
                                                     cyl(bm, 0.07, 1.4, M((DX - 0.7, DY, 1.35), (0, math.pi / 2, 0)), segs=5)], parent=r)
    part("dummy", mat("thatch"), lambda bm: [cyl(bm, 0.32, 0.8, M((DX, DY, 0.75)), r2=0.38, segs=6), ball(bm, 0.3, M((DX, DY, 1.95)))], parent=r)
    part("ground", mat("dirt", 0xA8864F), lambda bm: cyl(bm, 1.0, 0.04, M((DX, DY, 0)), segs=7), parent=r)
    banner(r, X0 - W / 2 + 0.6, Y0, H + 2.4, 1.1, 1.3)


def medieval():
    r = root()
    # stone garrison hall: walls, slate gable roof, arched door, two windows
    W, D, H, X0, Y0 = 4.4, 2.6, 2.3, -0.9, 0.7
    fy = Y0 - D / 2
    part("walls", mat("stone"), lambda bm: box(bm, (W, D, H), M((X0, Y0, 0))), parent=r)
    part("corners", mat("stone_dark"), lambda bm: [box(bm, (0.4, D + 0.1, H), M((X0 + sx * (W / 2 - 0.15), Y0, 0))) for sx in (-1, 1)]
         + [box(bm, (W + 0.1, D + 0.1, 0.35), M((X0, Y0, 0)))], parent=r)
    part("roof", mat("slate"), lambda bm: prism(bm, W + 0.8, D + 0.6, 1.5, M((X0, Y0, H))), parent=r)

    def door(bm):
        box(bm, (0.9, 0.1, 1.0), M((X0, fy - 0.03, 0)))
        cyl(bm, 0.45, 0.1, M((X0, fy + 0.02, 1.0), (math.pi / 2, 0, 0)), segs=10)
        for dx in (-1.4, 1.4):
            box(bm, (0.4, 0.1, 0.6), M((X0 + dx, fy - 0.03, 1.1)))
    part("door", mat("dark"), door, parent=r)
    # big team-blue banner with white cross hanging from a pole at the left corner
    banner(r, X0 - W / 2 - 0.3, fy, H + 2.3, 1.3, 2.0, charge=True)
    # weapon rack with blue heater shields in front-right
    RX, RY = 2.1, -1.2
    part("rack", mat("wood_dark"), lambda bm: [box(bm, (0.18, 0.18, 1.5), M((RX + dx, RY, 0))) for dx in (-1.1, 1.1)]
         + [box(bm, (2.5, 0.16, 0.16), M((RX, RY, 1.25)))], parent=r)
    tips = []

    def shafts(bm):
        for dx in (-0.75, 0.75):
            tips.append(spear(bm, RX + dx, RY + 0.25, -0.15, 2.4))
    part("spears", mat("wood"), shafts, parent=r)
    part("spear_tips", mat("steel", metal=0.5, rough=0.4), lambda bm: [cyl(bm, 0.14, 0.5, t, r2=0, segs=4) for t in tips], parent=r)
    heater = [(-0.5, 0.65), (0.5, 0.65), (0.5, 0.1), (0.3, -0.35), (0, -0.65), (-0.3, -0.35), (-0.5, 0.1)]
    shs = [(RX - 0.55, 0.85), (RX + 0.55, 0.85)]
    part("heaters", mat("team"), lambda bm: [plate(bm, heater, M((x, RY - 0.22, z)), 0.12) for x, z in shs], parent=r)
    part("heater_bands", mat("white"), lambda bm: [box(bm, (0.2, 0.1, 0.9), M((x, RY - 0.3, z - 0.4))) for x, z in shs], parent=r)
    part("barrel", mat("wood"), lambda bm: cyl(bm, 0.4, 0.9, M((-3.2, -1.0, 0)), segs=8), parent=r)
    part("hoops", mat("iron"), lambda bm: [cyl(bm, 0.43, 0.1, M((-3.2, -1.0, z)), segs=8) for z in (0.15, 0.65)], parent=r)


lp.setup()
sheets = []
for era, build in (("stone", stone), ("bronze", bronze), ("medieval", medieval)):
    lp.clear()
    build()
    f = lp.render(era, "building", "barracks", {"idle": 1}, lambda s, i, n: None)
    sheets.append((era, f, lp.CANVAS["building"][1]))
lp.contact_sheet(sheets, lp.PREVIEW / "building" / "barracks.png")
