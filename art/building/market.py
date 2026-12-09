"""Building `market` in three eras: stone barter place, bronze market stall with striped awning, medieval merchant house."""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, prism, part, empty, mat
from mathutils import Vector

TURN = 0.28          # turned so the right side goes back: depth shows (as palisade/smithy)
ROOT_Y = -1.0        # pull toward the camera so the picture centres on the anchor
COIN = 0xF0C674      # gold coin colour of the code graphic


def flag(bm, m, length=1.3, height=0.8):
    """Triangle pennant, flat in the XZ plane, hanging from the local origin along +X / -Z (palisade.py)."""
    pts = [(0, 0), (length, -height / 2), (0, -height)]
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-0.04, 0.04) for x, z in pts]
    bm.faces.new(vs[:3][::-1])
    bm.faces.new(vs[3:])
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((vs[i], vs[j], vs[3 + j], vs[3 + i]))


def root():
    return empty("root", loc=(-0.2, ROOT_Y, 0), rot=(0, 0, TURN))


def pennant(r, x, y, z, pole=1.5):
    part("pole", mat("wood_dark"), lambda bm: cyl(bm, 0.07, pole, M((x, y, z))), parent=r)
    part("pennant", mat("team"), lambda bm: flag(bm, M((x + 0.05, y, z + pole - 0.05)), 1.3, 0.8), parent=r)


def coins(r, pts, name="coins"):
    """Stacks of gold coins: (x, y, z, count)."""
    part(name, mat("coin", COIN, metal=0.4, rough=0.35),
         lambda bm: [cyl(bm, 0.24, 0.1, M((x, y, z + k * 0.11)), segs=7) for x, y, z, n in pts for k in range(n)], parent=r)


def stone():
    r = root()
    # drying frame behind: two forked posts, crossbar, three hides hanging
    FX, FY, FH = -1.0, 1.0, 2.6
    part("frame", mat("bark"), lambda bm: [cyl(bm, 0.16, FH + 0.2, M((FX + x, FY, 0))) for x in (-2.0, 2.0)]
         + [cyl(bm, 0.12, 4.6, M((FX - 2.3, FY, FH), (0, math.pi / 2, 0)))], parent=r)
    part("hides", mat("hide_light", 0xC9A473), lambda bm: [box(bm, (1.1, 0.1, 1.5 + 0.2 * k), M((FX - 1.3 + 1.3 * k, FY - 0.15, FH - 1.5 - 0.2 * k)))
                                           for k in range(3)], parent=r)
    part("hide_dark", mat("fur"), lambda bm: box(bm, (0.9, 0.1, 1.1), M((FX + 0.0, FY - 0.25, FH - 1.2))), parent=r)
    # woven mat with goods in front
    MX, MY = 0.2, -1.1
    part("mat", mat("thatch"), lambda bm: box(bm, (3.4, 2.0, 0.08), M((MX, MY, 0))), parent=r)
    part("mat_weave", mat("wood"), lambda bm: [box(bm, (3.4, 0.14, 0.1), M((MX, MY + y, 0))) for y in (-0.6, 0.0, 0.6)], parent=r)
    part("pots", mat("terracotta"), lambda bm: [cyl(bm, 0.36, 0.7, M((MX - 1.1 + dx, MY + dy, 0.08)), r2=0.24, segs=7)
                                                for dx, dy in ((0, 0.4), (0.55, -0.3))], parent=r)
    part("fruit", mat("fruit", 0xC8A030), lambda bm: [ball(bm, 0.2, M((MX + 0.3 + dx, MY + dy, 0.25)))
                                                      for dx, dy in ((0, 0), (0.35, 0.1), (0.15, 0.35), (0.2, 0.15))], parent=r)
    part("fruit_red", mat("berry", 0x8E3A50), lambda bm: [ball(bm, 0.18, M((MX + 0.6 + dx, MY - 0.4 + dy, 0.22)))
                                                          for dx, dy in ((0, 0), (0.3, 0.05))], parent=r)
    part("bones", mat("bone"), lambda bm: [cyl(bm, 0.1, 1.0, M((MX + 1.0, MY + 0.3 + dy, 0.18), (0, math.pi / 2, a)))
                                           for dy, a in ((0, 0.2), (0.25, -0.3))]
         + [ball(bm, 0.16, M((MX + 1.0 + dx, MY + 0.3 + dy, 0.18))) for dx, dy in ((0, 0), (0.98, 0.2), (0, 0.25), (0.96, -0.05))], parent=r)
    # pile of amber and shells: the "money"
    AX, AY = 2.6, -0.6
    part("amber", mat("amber", COIN, rough=0.4), lambda bm: [ball(bm, 0.24, M((AX + dx, AY + dy, z)))
                                                             for dx, dy, z in ((0, 0, 0.2), (0.4, 0.1, 0.2), (0.2, -0.35, 0.2),
                                                                               (-0.3, -0.25, 0.2), (0.15, -0.1, 0.5))], parent=r)
    part("shells", mat("white"), lambda bm: [cyl(bm, 0.22, 0.25, M((AX + dx, AY + dy, 0)), r2=0, segs=5)
                                             for dx, dy in ((0.6, -0.4), (-0.5, 0.25), (0.65, 0.4))], parent=r)
    pennant(r, FX + 2.0, FY, FH + 0.2, 1.3)


def bronze():
    r = root()
    # stall: four poles, striped linen awning sloping to the front
    W, D, H = 4.6, 2.2, 2.2
    SX, SY = -0.4, 0.6
    part("poles", mat("wood"), lambda bm: [cyl(bm, 0.12, H + (0.4 if y > 0 else 0), M((SX + x, SY + y, 0)))
                                           for x in (-W / 2, W / 2) for y in (-D / 2, D / 2)], parent=r)
    n = 6
    tilt = math.atan2(0.4, D)

    def stripes(bm, odd):
        for i in range(n):
            if i % 2 == odd:
                x = SX - W / 2 - 0.3 + (i + 0.5) * (W + 0.6) / n
                box(bm, ((W + 0.6) / n, D + 0.7, 0.08), M((x, SY, H + 0.2), (tilt, 0, 0)))
                box(bm, ((W + 0.6) / n, 0.08, 0.45), M((x, SY - D / 2 - 0.35, H - 0.25)))  # front valance
    part("awning", mat("linen"), lambda bm: stripes(bm, 0), parent=r)
    part("awning_stripe", mat("stripe", 0xB5523B), lambda bm: stripes(bm, 1), parent=r)
    # table with goods and coins
    TX, TY = SX, SY - D / 2 - 0.4
    part("table", mat("wood_dark"), lambda bm: [box(bm, (3.2, 1.1, 0.15), M((TX, TY, 0.9)))]
         + [box(bm, (0.18, 0.18, 0.9), M((TX + x, TY + y, 0))) for x in (-1.4, 1.4) for y in (-0.4, 0.4)], parent=r)
    part("cloth", mat("cloth", 0x3E6E8E), lambda bm: box(bm, (3.0, 0.08, 0.5), M((TX, TY - 0.56, 0.55))), parent=r)
    part("jars", mat("terracotta"), lambda bm: [(ball(bm, 0.3, M((TX - 1.0 + dx, TY, 1.35), scale=(1, 1, 1.2))),
                                                 cyl(bm, 0.14, 0.25, M((TX - 1.0 + dx, TY, 1.6))))
                                                for dx in (0, 0.7)], parent=r)
    part("bread", mat("fruit", 0xC8A030), lambda bm: [ball(bm, 0.22, M((TX + 0.35 + dx, TY + 0.1, 1.15), scale=(1.2, 1, 0.7)))
                                                      for dx in (0, 0.4)], parent=r)
    coins(r, [(TX + 1.15, TY - 0.15, 1.05, 3), (TX + 0.75, TY - 0.3, 1.05, 2), (TX + 1.2, TY + 0.3, 1.05, 1)])
    # amphorae standing in front, to the right
    def amphora(bm, x, y, s=1.0):
        cyl(bm, 0.12 * s, 0.35 * s, M((x, y, 0)), r2=0.3 * s, segs=7)
        ball(bm, 0.42 * s, M((x, y, 0.75 * s), scale=(1, 1, 1.25)), segs=7)
        cyl(bm, 0.14 * s, 0.6 * s, M((x, y, 1.1 * s)), segs=6)
        cyl(bm, 0.22 * s, 0.1 * s, M((x, y, 1.65 * s)), segs=6)
    part("amphorae", mat("clay_jar", 0xB5653A), lambda bm: [amphora(bm, x, y, s) for x, y, s in
                                                           ((2.9, 0.3, 1.0), (3.6, 1.0, 0.9), (2.9, -1.2, 0.75))], parent=r)
    part("jar_bands", mat("dark"), lambda bm: [cyl(bm, 0.44 * s, 0.08, M((x, y, 0.8 * s)), segs=7) for x, y, s in
                                               ((2.9, 0.3, 1.0), (3.6, 1.0, 0.9), (2.9, -1.2, 0.75))], parent=r)
    part("basket", mat("thatch"), lambda bm: cyl(bm, 0.45, 0.45, M((-3.4, -0.9, 0)), r2=0.55, segs=7), parent=r)
    part("basket_fill", mat("fruit", 0xC8A030), lambda bm: ball(bm, 0.45, M((-3.4, -0.9, 0.45), scale=(1, 1, 0.5))), parent=r)
    pennant(r, SX + W / 2, SY + D / 2, H + 0.4, 1.1)


def medieval():
    r = root()
    # timber-framed merchant house: plaster, dark beams, tiled roof, open counter front
    W, D, H = 4.4, 2.6, 2.4
    X0, Y0 = -1.0, 0.6
    part("plinth", mat("stone"), lambda bm: box(bm, (W + 0.2, D + 0.2, 0.3), M((X0, Y0, 0))), parent=r)
    part("walls", mat("plaster", 0xE6D6B4), lambda bm: box(bm, (W, D, H), M((X0, Y0, 0))), parent=r)
    fy = Y0 - D / 2 - 0.05
    OX, OW = X0 + 0.5, 2.4   # shop opening

    def beams(bm):
        for x in (-W / 2, OX - X0 - OW / 2 - 0.1, OX - X0 + OW / 2 + 0.1, W / 2):
            box(bm, (0.2, 0.12, H), M((X0 + x, fy, 0)))
        for z in (0.3, H - 0.2):
            box(bm, (W + 0.1, 0.12, 0.2), M((X0, fy, z)))
        box(bm, (0.16, 0.1, 1.7), M((X0 - W / 2 + 0.4, fy, 0.5), (0, 0.45, 0)))
    part("beams", mat("plaster_beam", 0x4A3220), beams, parent=r)
    part("roof", mat("rooftile", 0x6A3A28), lambda bm: prism(bm, W + 0.8, D + 0.6, 1.4, M((X0, Y0, H))), parent=r)
    part("shop", mat("dark"), lambda bm: box(bm, (OW, 0.1, 1.3), M((OX, fy - 0.03, 0.9))), parent=r)
    # shutter folded down as the counter, with goods
    part("counter", mat("wood"), lambda bm: [box(bm, (OW + 0.3, 0.8, 0.15), M((OX, fy - 0.4, 0.85))),
                                             box(bm, (OW + 0.3, 0.15, 0.85), M((OX, fy - 0.75, 0)))], parent=r)
    part("awning", mat("plaster_beam", 0x4A3220), lambda bm: box(bm, (OW + 0.4, 0.9, 0.12), M((OX, fy - 0.4, 2.15), (-0.35, 0, 0))), parent=r)
    part("cloth", mat("cloth", 0x3E6E8E), lambda bm: box(bm, (0.8, 0.5, 0.3), M((OX - 0.6, fy - 0.4, 1.0))), parent=r)
    coins(r, [(OX + 0.3, fy - 0.45, 1.0, 3), (OX + 0.75, fy - 0.35, 1.0, 2)])
    # hanging sign on a bracket at the left corner
    SXs = X0 - W / 2 - 0.1
    part("bracket", mat("iron"), lambda bm: box(bm, (1.3, 0.1, 0.1), M((SXs - 0.6, fy + 0.1, 2.0))), parent=r)
    part("sign", mat("wood"), lambda bm: box(bm, (0.9, 0.1, 0.7), M((SXs - 0.8, fy + 0.1, 1.2))), parent=r)
    part("sign_coin", mat("coin", COIN, metal=0.4, rough=0.35),
         lambda bm: cyl(bm, 0.24, 0.08, M((SXs - 0.8, fy + 0.02, 1.55), (math.pi / 2, 0, 0)), segs=8), parent=r)
    # barrels, crates, sacks and the coin chest out front on the right
    part("barrels", mat("wood"), lambda bm: [cyl(bm, 0.45, 1.0, M((x, y, 0)), segs=8) for x, y in ((2.4, 0.1), (3.2, 0.5))], parent=r)
    part("hoops", mat("iron"), lambda bm: [cyl(bm, 0.48, 0.1, M((x, y, z)), segs=8) for x, y in ((2.4, 0.1), (3.2, 0.5)) for z in (0.2, 0.75)], parent=r)
    part("crates", mat("crate", 0xA07A48), lambda bm: [box(bm, (0.8, 0.8, 0.8), M((1.6, -1.6, 0), (0, 0, 0.2))),
                                                       box(bm, (0.65, 0.65, 0.6), M((1.6, -1.6, 0.8), (0, 0, -0.2)))], parent=r)
    part("sacks", mat("sack", 0xA58A5C), lambda bm: [ball(bm, 0.42, M((x, y, 0.4), scale=(1, 1, 1.1))) for x, y in ((3.3, -0.6), (2.8, -1.3))]
         + [cyl(bm, 0.14, 0.4, M((x, y, 0.78)), r2=0.24) for x, y in ((3.3, -0.6), (2.8, -1.3))], parent=r)
    part("chest", mat("wood_dark"), lambda bm: box(bm, (1.0, 0.7, 0.55), M((-0.4, -1.6, 0))), parent=r)
    part("chest_bands", mat("iron"), lambda bm: [box(bm, (0.12, 0.74, 0.58), M((-0.4 + x, -1.6, 0))) for x in (-0.38, 0.38)], parent=r)
    part("chest_gold", mat("coin", COIN, metal=0.4, rough=0.35),
         lambda bm: [ball(bm, 0.28, M((-0.4 + dx, -1.6, 0.55), scale=(1, 0.9, 0.55))) for dx in (-0.2, 0.2)], parent=r)
    pennant(r, X0 + W / 2 + 0.1, fy, H, 1.6)


lp.setup()
sheets = []
for era, build in (("stone", stone), ("bronze", bronze), ("medieval", medieval)):
    lp.clear()
    build()
    f = lp.render(era, "building", "market", {"idle": 1}, lambda s, i, n: None)
    sheets.append((era, f, lp.CANVAS["building"][1]))
lp.contact_sheet(sheets, lp.PREVIEW / "building" / "market.png")
