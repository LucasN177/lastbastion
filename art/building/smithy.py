"""Building `smithy` in three eras: stone workshop lean-to, bronze foundry with clay furnace, medieval half-timbered forge."""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, box, cyl, ball, prism, part, empty, mat
from mathutils import Vector

TURN = 0.28          # turned so the right side goes back: depth shows (as palisade)
ROOT_Y = -1.0        # pull toward the camera so the picture centres on the anchor
GLOW = 1.4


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


def fire(r, x, y, z=0.0, s=1.0):
    part("logs", mat("wood_dark"), lambda bm: [cyl(bm, 0.12 * s, 1.0 * s, M((x - 0.5 * s * math.cos(a), y - 0.5 * s * math.sin(a), z + 0.1),
                                                                         (0, math.pi / 2, a)), segs=5)
                                                for a in (0.3, 2.4, 4.4)], parent=r)
    part("flame", mat("fire", emit=GLOW), lambda bm: cyl(bm, 0.42 * s, 1.0 * s, M((x, y, z + 0.1)), r2=0, segs=5), parent=r)
    part("flame_core", mat("flame", emit=GLOW), lambda bm: cyl(bm, 0.24 * s, 0.75 * s, M((x + 0.05, y - 0.2, z + 0.1)), r2=0, segs=5), parent=r)


def stone():
    r = root()
    # open shelter behind: four poles under a steep thatch gable, hide hung at the back
    W, D, P, SX, SY = 3.6, 2.4, 1.8, -0.9, 0.9
    part("poles", mat("bark"), lambda bm: [cyl(bm, 0.16, P + 0.3, M((SX + x, SY + y, 0))) for x in (-W / 2 + 0.2, W / 2 - 0.2)
                                           for y in (-D / 2, D / 2)], parent=r)
    part("roof", mat("thatch"), lambda bm: prism(bm, W + 1.0, D + 0.7, 1.7, M((SX, SY, P))), parent=r)
    part("hide", mat("hide"), lambda bm: box(bm, (W - 0.4, 0.12, P), M((SX, SY + D / 2, 0))), parent=r)
    # big flat anvil stone out front + stone hammer resting on it
    AX, AY = 0.5, -1.1
    part("anvil", mat("rock_light"), lambda bm: [box(bm, (1.6, 1.2, 0.8), M((AX, AY, 0))),
                                                  box(bm, (2.0, 1.4, 0.3), M((AX, AY, 0.8)))], parent=r)
    part("handle", mat("wood"), lambda bm: cyl(bm, 0.1, 1.4, M((AX - 0.6, AY - 0.3, 1.2), (0, math.pi / 2 - 0.2, 0.3))), parent=r)
    part("hammer", mat("rock"), lambda bm: ball(bm, 0.42, M((AX + 0.7, AY + 0.1, 1.5), scale=(1.2, 0.9, 0.8))), parent=r)
    part("tools", mat("rock"), lambda bm: [ball(bm, 0.3, M((x, -1.6, 0.2), scale=(1.3, 1, 0.7))) for x in (-1.6, -0.9)], parent=r)
    fire(r, 2.8, -0.4, 0, 1.1)
    part("ring", mat("rock"), lambda bm: [ball(bm, 0.2, M((2.8 + 0.75 * math.cos(a), -0.4 + 0.75 * math.sin(a), 0.1)))
                                          for a in [k * math.pi / 4 for k in range(8)]], parent=r)
    pennant(r, SX, SY - D / 2 - 0.35, P + 1.35, 1.3)


def bronze():
    r = root()
    # mud-brick foundry hall behind, domed clay furnace in front
    def hall(bm):
        box(bm, (4.8, 2.4, 2.4), M((-0.4, 1.0, 0)))
        box(bm, (5.1, 2.7, 0.3), M((-0.4, 1.0, 2.4)))
        for x in (-2.6, -1.4, 0.6, 1.8):  # merlons
            box(bm, (0.5, 0.5, 0.35), M((x, -0.1, 2.7)))
    part("hall", mat("clay"), hall, parent=r)
    part("door", mat("dark"), lambda bm: box(bm, (1.0, 0.1, 1.6), M((1.0, -0.22, 0))), parent=r)
    part("glaze", mat("glaze", 0x2A5FB8, rough=0.3), lambda bm: box(bm, (4.8, 0.1, 0.3), M((-0.4, -0.22, 1.9))), parent=r)
    # furnace: dome on a plinth, glowing mouth and vent
    part("furnace", mat("terracotta"), lambda bm: [cyl(bm, 1.25, 0.6, M((-1.3, -1.0, 0)), segs=8),
                                                    ball(bm, 1.25, M((-1.3, -1.0, 0.6), scale=(1, 1, 1.15)), segs=8),
                                                    cyl(bm, 0.38, 0.7, M((-1.3, -1.0, 1.8)), r2=0.3, segs=6)], parent=r)
    part("mouth", mat("fire", emit=GLOW), lambda bm: box(bm, (0.9, 0.3, 0.75), M((-1.3, -2.15, 0.25))), parent=r)
    part("mouth_core", mat("flame", emit=GLOW), lambda bm: box(bm, (0.45, 0.3, 0.4), M((-1.3, -2.22, 0.25))), parent=r)
    part("vent", mat("flame", emit=GLOW), lambda bm: cyl(bm, 0.24, 0.12, M((-1.3, -1.0, 2.45)), segs=6), parent=r)
    # bellows (hide wedge + wooden handle) at the furnace's left
    part("bellows", mat("hide"), lambda bm: prism(bm, 0.9, 1.2, 0.7, M((-3.0, -1.4, 0), (0, 0, math.pi / 2))), parent=r)
    part("bellows_rod", mat("wood"), lambda bm: cyl(bm, 0.08, 0.9, M((-3.0, -1.4, 0.6), (0.5, 0, 0))), parent=r)
    # casting mould with glowing bronze, stacked ingots
    part("mould", mat("stone_dark"), lambda bm: box(bm, (1.5, 0.9, 0.35), M((1.0, -1.7, 0))), parent=r)
    part("cast", mat("bronze", emit=1.2), lambda bm: box(bm, (1.1, 0.5, 0.1), M((1.0, -1.7, 0.33))), parent=r)
    part("ingots", mat("bronze", metal=0.5, rough=0.4), lambda bm: [box(bm, (0.65, 0.32, 0.25), M((2.5 + dx, -1.4 + dy, z)))
                                                                    for dx, dy, z in ((0, 0, 0), (0, 0.4, 0), (0, 0.2, 0.25))], parent=r)
    pennant(r, 1.9, -0.1, 2.7, 1.5)


def medieval():
    r = root()
    # half-timbered forge: plaster walls, dark beams, tiled gable roof, stone chimney
    W, D, H = 4.6, 2.6, 2.2
    X0, Y0 = -0.8, 0.4
    part("plinth", mat("stone"), lambda bm: box(bm, (W + 0.2, D + 0.2, 0.4), M((X0, Y0, 0))), parent=r)
    part("walls", mat("plaster", 0xD8C8A8), lambda bm: box(bm, (W, D, H), M((X0, Y0, 0))), parent=r)
    fy = Y0 - D / 2 - 0.05

    def beams(bm):
        for x in (-W / 2, -W / 2 + 1.5, W / 2 - 1.5, W / 2):
            box(bm, (0.2, 0.12, H), M((X0 + x, fy, 0)))
        for z in (0.35, H - 0.2):
            box(bm, (W + 0.1, 0.12, 0.2), M((X0, fy, z)))
        for sx in (-1, 1):  # diagonal braces on the side panels
            box(bm, (0.16, 0.1, 1.85), M((X0 + sx * (W / 2 - 0.75), fy, 0.45), (0, sx * 0.55, 0)))
    part("beams", mat("plaster_beam", 0x4A3220), beams, parent=r)
    part("roof", mat("rooftile"), lambda bm: prism(bm, W + 0.8, D + 0.6, 1.3, M((X0, Y0, H))), parent=r)
    part("chimney", mat("stone_dark"), lambda bm: [box(bm, (0.8, 0.8, 3.7), M((X0 + 1.3, Y0 + 0.4, 0))),
                                                   box(bm, (1.0, 1.0, 0.25), M((X0 + 1.3, Y0 + 0.4, 3.7)))], parent=r)
    # open hearth in the front wall, glowing
    part("hearth", mat("dark"), lambda bm: box(bm, (1.2, 0.1, 1.2), M((X0, fy - 0.05, 0.4))), parent=r)
    part("embers", mat("fire", emit=GLOW), lambda bm: box(bm, (0.9, 0.12, 0.55), M((X0, fy - 0.1, 0.4))), parent=r)
    part("embers_core", mat("flame", emit=GLOW), lambda bm: box(bm, (0.45, 0.12, 0.3), M((X0, fy - 0.16, 0.4))), parent=r)
    # anvil on a stump out front, hammer leaning
    AX, AY = 2.4, -1.0
    part("stump", mat("wood"), lambda bm: cyl(bm, 0.5, 0.7, M((AX, AY, 0)), segs=7), parent=r)

    def anvil(bm):
        box(bm, (0.6, 0.5, 0.35), M((AX, AY, 0.7)))
        box(bm, (1.4, 0.6, 0.35), M((AX, AY, 1.05)))
        cyl(bm, 0.28, 0.6, M((AX - 0.7, AY, 1.22), (0, -math.pi / 2, 0)), r2=0.02, segs=4)  # horn
    part("anvil", mat("iron", metal=0.4, rough=0.5), anvil, parent=r)
    part("hot_iron", mat("fire", emit=GLOW), lambda bm: box(bm, (0.7, 0.18, 0.12), M((AX + 0.1, AY - 0.05, 1.4))), parent=r)
    part("hammer_handle", mat("wood"), lambda bm: cyl(bm, 0.09, 1.4, M((AX + 1.4, AY - 0.2, 0), (0, -0.35, 0))), parent=r)
    part("hammer", mat("steel", metal=0.5, rough=0.4), lambda bm: box(bm, (0.35, 0.35, 0.7), M((AX + 1.4, AY - 0.2, 0), (0, -0.35, 0)) @ M((0, 0, 1.2), (0, math.pi / 2, 0)) @ M((0, 0, -0.35))), parent=r)
    pennant(r, X0 - W / 2 - 0.1, Y0 - D / 2 - 0.1, 0, H + 1.7)


lp.setup()
sheets = []
for era, build in (("stone", stone), ("bronze", bronze), ("medieval", medieval)):
    lp.clear()
    build()
    f = lp.render(era, "building", "smithy", {"idle": 1}, lambda s, i, n: None)
    sheets.append((era, f, lp.CANVAS["building"][1]))
lp.contact_sheet(sheets, lp.PREVIEW / "building" / "smithy.png")
