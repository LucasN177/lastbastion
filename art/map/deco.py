"""Last Bastion: map decorations `decoSmall` and `decoLarge` for every map era. Each asset holds its variants
as the frames of `idle` (variant i = frame i). Calm on purpose: colours mixed towards the era grass, thin or no
outline, so towers and units stay the most readable things. No signal colours (team blue, hp red, coin gold).

decoSmall (6, <= 20 game px): two grass tufts, flower clump, pebbles, one era detail, tuft with a pebble.
decoLarge (4-5, <= 44 game px wide): bush, boulder and era props.

Run (from the repo root): blender -b --factory-startup --python-exit-code 1 --python art/map/deco.py [-- era=bronze]
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import lowpoly as lp
from lowpoly import M, ball, box, cyl, part
from mathutils import Matrix, Vector

SMALL_OUTLINE = 0   # tufts and pebbles blend into the ground
SMALL_SCALE = 1.35
LARGE_OUTLINE = 2   # 1 game px: large props keep a shape, but less than units (4)


def mix(a, b, t):
    return sum(int(((a >> s & 255) * (1 - t) + (b >> s & 255) * t)) << s for s in (16, 8, 0))


def col(h):
    return lp.mat(f"c{h:06x}", h)


def stick(bm, p0, p1, r, r2=None, segs=6):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    cyl(bm, r, d.length, Matrix.Translation(p0) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4(), r2=r2, segs=segs)


def rock(bm, r, m=Matrix(), seed=0, squash=0.65, jitter=0.2):
    """Irregular low-poly stone centred on the local origin."""
    rnd = random.Random(seed)
    g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r, matrix=Matrix())
    for v in g["verts"]:
        v.co *= 1 + rnd.uniform(-jitter, jitter)
        v.co.z *= squash
        v.co = m @ v.co


class Era:
    """Muted era colours: everything is mixed towards the grass so it sits on the ground calmly."""

    def __init__(self, era):
        t = lp.THEME[era]
        self.era, self.grass, self.dark = era, t["grass"], t["grass_dark"]
        self.m = lambda h, k=0.3: col(mix(lp.PAL.get(h, h) if isinstance(h, str) else h, self.grass, k))
        self.blade = col(mix(self.dark, 0x000000, 0.12))
        self.blade_hi = col(mix(self.grass, 0xD8D488, 0.28))
        self.leaf = col(mix(self.dark, 0x203018, 0.25))
        self.leaf_hi = col(mix(self.grass, 0x90A050, 0.2))
        rockc = {"stone": "rock", "bronze": 0xA8987A, "medieval": "stone", "gunpowder": 0x8A847A, "industrial": "concrete"}[era]
        rc = mix(lp.PAL.get(rockc, rockc) if isinstance(rockc, str) else rockc, 0, 0.12)
        self.rock = self.m(rc, 0.35)
        self.rock_dark = self.m(mix(rc, 0, 0.25), 0.3)
        self.flower = col({"stone": 0xE2DED2, "bronze": 0xE0D49C, "medieval": 0xC4B6D2, "gunpowder": 0xE2DED2,
                           "industrial": 0xD0C8A4}[era])


# ------------------------------------------------------------------ small variants

def tuft(e, v, n=7, h=0.55, spread=0.42, seed=0, x=0.0, y=0.0):
    rnd = random.Random(seed)
    for k in range(n):
        a = 2 * math.pi * k / n + rnd.uniform(-0.3, 0.3)
        lean = rnd.uniform(0.15, 0.45)
        r = rnd.uniform(0.05, spread * 0.5)
        hh = h * rnd.uniform(0.7, 1.1)
        p0 = (x + r * math.cos(a), y + r * math.sin(a) * 0.7, 0)
        p1 = (p0[0] + lean * math.cos(a) * hh, p0[1] + lean * math.sin(a) * hh * 0.5, hh)
        part(f"v{v}_blade{k}", e.blade_hi if k % 2 else e.blade, lambda bm, p0=p0, p1=p1: stick(bm, p0, p1, 0.07, r2=0, segs=3))


def small_detail(e, v):
    era = e.era
    if era == "stone":      # bone lying in the grass
        part(f"v{v}_bone", e.m("bone", 0.4), lambda bm: (stick(bm, (-0.32, 0, 0.06), (0.32, 0, 0.06), 0.06, segs=5),
                                                          ball(bm, 0.1, M((-0.36, 0.06, 0.08))), ball(bm, 0.1, M((-0.36, -0.06, 0.08))),
                                                          ball(bm, 0.1, M((0.36, 0.06, 0.08))), ball(bm, 0.1, M((0.36, -0.06, 0.08)))),
             rot=(0, 0, 0.5))
        tuft(e, v, n=4, h=0.35, seed=4, x=0.25, y=0.15)
    elif era == "bronze":   # two pottery shards
        part(f"v{v}_shard0", e.m("terracotta", 0.3), lambda bm: box(bm, (0.42, 0.06, 0.3)), loc=(-0.12, 0, 0), rot=(0.5, 0.2, 0.4))
        part(f"v{v}_shard1", e.m("clay", 0.3), lambda bm: box(bm, (0.3, 0.3, 0.05)), loc=(0.22, -0.12, 0), rot=(0.15, 0.1, 0.7))
        tuft(e, v, n=4, h=0.35, seed=5, x=-0.22, y=0.2)
    elif era == "medieval":  # spent arrow stuck in the ground
        tip, tail = (0, 0, 0), (-0.35, 0.05, 0.72)
        part(f"v{v}_arrow", e.m("wood", 0.2), lambda bm: stick(bm, tip, tail, 0.045, segs=4))
        part(f"v{v}_fletch", e.m(0xD8D0BC, 0.25), lambda bm: box(bm, (0.16, 0.04, 0.2), M((-0.3, 0.05, 0.56), (0, -0.45, 0))))
        tuft(e, v, n=5, h=0.35, seed=6)
    elif era == "gunpowder":  # half-buried cannonball
        part(f"v{v}_ball", e.m("iron", 0.25), lambda bm: ball(bm, 0.28, segs=10), loc=(0, 0, 0.12))
        tuft(e, v, n=5, h=0.32, seed=7, x=-0.1, y=0.1)
    else:                    # rusty cog leaning in the grass
        def cog(bm):
            cyl(bm, 0.3, 0.08, segs=8)
            for k in range(8):
                a = 2 * math.pi * k / 8
                box(bm, (0.12, 0.12, 0.08), M((0.34 * math.cos(a), 0.34 * math.sin(a), 0), (0, 0, a)))
        part(f"v{v}_cog", e.m("rust", 0.3), cog, loc=(0, 0, 0.3), rot=(1.2, 0, 0.3))
        part(f"v{v}_hub", e.m("soot", 0.3), lambda bm: cyl(bm, 0.1, 0.12, segs=6), loc=(0, 0, 0.3), rot=(1.2, 0, 0.3))
        tuft(e, v, n=4, h=0.3, seed=8, x=0.2, y=-0.1)


def build_small(e):
    tuft(e, 0, n=7, h=0.55, seed=1)
    tuft(e, 1, n=9, h=0.75, spread=0.55, seed=2)
    # flower clump: low leaves with a few muted blossoms
    tuft(e, 2, n=6, h=0.4, seed=3)
    for k, (x, y, z) in enumerate([(-0.2, 0.0, 0.42), (0.12, 0.08, 0.5), (0.25, -0.12, 0.36), (-0.02, -0.15, 0.3)]):
        part(f"v2_stem{k}", e.blade, lambda bm, x=x, y=y, z=z: stick(bm, (x * 0.4, y * 0.4, 0), (x, y, z), 0.035, segs=3))
        part(f"v2_flower{k}", e.flower, lambda bm: ball(bm, 0.09), loc=(x, y, z))
    # pebbles
    for k, (x, y, r) in enumerate([(-0.25, 0.05, 0.2), (0.15, -0.05, 0.15), (0.05, 0.22, 0.11)]):
        part(f"v3_pebble{k}", e.rock if k != 1 else e.rock_dark, lambda bm, r=r, k=k: rock(bm, r, seed=k), loc=(x, y, r * 0.3))
    small_detail(e, 4)
    tuft(e, 5, n=6, h=0.5, seed=9, x=-0.1)
    part("v5_pebble", e.rock, lambda bm: rock(bm, 0.18, seed=5), loc=(0.25, -0.08, 0.05))
    for ob in lp._model_objects():  # modelled small, scaled up to ~18 game px
        if ob.parent is None:
            ob.location *= SMALL_SCALE
            ob.scale *= SMALL_SCALE
    return 6


# ------------------------------------------------------------------ large variants

def bush(e, v):
    for k, (x, y, z, r) in enumerate([(-0.5, 0.1, 0.4, 0.55), (0.35, 0.15, 0.45, 0.6), (0, -0.1, 0.65, 0.62),
                                      (-0.15, -0.35, 0.3, 0.42), (0.6, -0.3, 0.25, 0.38)]):
        part(f"v{v}_leaf{k}", e.leaf if k % 2 == 0 else e.leaf_hi, lambda bm, r=r, k=k: rock(bm, r, seed=10 + k, squash=0.85, jitter=0.12),
             loc=(x, y, z))


def boulder(e, v):
    part(f"v{v}_big", e.rock, lambda bm: rock(bm, 0.85, seed=21, squash=0.7), loc=(-0.15, 0, 0.4))
    part(f"v{v}_small", e.rock_dark, lambda bm: rock(bm, 0.38, seed=22), loc=(0.75, -0.25, 0.12))
    tuft(e, v, n=5, h=0.4, seed=23, x=-0.9, y=-0.3)


def log(e, v):
    part(f"v{v}_log", e.m("bark", 0.2), lambda bm: cyl(bm, 0.36, 2.0, M((-1.0, 0, 0.32), (0, math.pi / 2, 0)), segs=7), rot=(0, 0, 0.25))
    part(f"v{v}_end", e.m("wood", 0.15), lambda bm: cyl(bm, 0.3, 0.04, M((1.0, 0, 0.32), (0, math.pi / 2, 0)), segs=7), rot=(0, 0, 0.25))
    part(f"v{v}_branch", e.m("bark", 0.2), lambda bm: stick(bm, (-0.3, 0, 0.55), (-0.1, -0.2, 0.95), 0.08, segs=5), rot=(0, 0, 0.25))
    tuft(e, v, n=5, h=0.4, seed=31, x=-0.2, y=-0.45)


def bones(e, v):
    bone = e.m("bone", 0.4)
    for k, y in enumerate((0.35, 0.0, -0.35)):   # mammoth ribs arching out of the ground, seen side-on
        h, w = 0.9 - 0.15 * abs(k - 1), 0.6 - 0.08 * abs(k - 1)
        pts = [(-0.2 - w * math.cos(math.pi * t / 6), y, h * math.sin(math.pi * t / 6) ** 0.8) for t in range(7)]
        part(f"v{v}_rib{k}", bone, lambda bm, pts=pts: [stick(bm, pts[i], pts[i + 1], 0.075, segs=5) for i in range(6)])
    part(f"v{v}_tusk", bone, lambda bm: [stick(bm, p, q, r, segs=5) for p, q, r in
                                         [((0.7, -0.4, 0.05), (1.05, -0.5, 0.3), 0.1), ((1.05, -0.5, 0.3), (1.15, -0.3, 0.55), 0.07)]])
    part(f"v{v}_stone", e.rock, lambda bm: rock(bm, 0.22, seed=41), loc=(-0.95, -0.35, 0.08))


def dry_shrub(e, v):
    tw = e.m(0x7A6448, 0.15)
    rnd = random.Random(51)
    for k in range(7):
        a = 2 * math.pi * k / 7 + rnd.uniform(-0.2, 0.2)
        top = (0.75 * math.cos(a), 0.45 * math.sin(a), rnd.uniform(0.8, 1.25))
        mid = (top[0] * 0.5, top[1] * 0.5, top[2] * 0.55)
        part(f"v{v}_twig{k}", tw, lambda bm, top=top, mid=mid: (stick(bm, (0, 0, 0), mid, 0.06, segs=4), stick(bm, mid, top, 0.04, segs=4),
                                                                 stick(bm, mid, (mid[0] * 1.6, mid[1] * 1.6 - 0.1, top[2] * 0.75), 0.035, segs=4)))
        if k % 2 == 0:
            part(f"v{v}_dryleaf{k}", e.m(0x9A9458, 0.2), lambda bm: rock(bm, 0.17, seed=k), loc=top)
    tuft(e, v, n=4, h=0.3, seed=52, x=0.3, y=-0.3)


def amphora(e, v):
    tc = e.m("terracotta", 0.3)
    m = M((0, 0, 0.36), (0, math.pi / 2 - 0.15, 0.35))
    part(f"v{v}_body", tc, lambda bm: (cyl(bm, 0.36, 0.55, m @ M((0, 0, -0.55)), r2=0.4, segs=8), cyl(bm, 0.4, 0.45, m, r2=0.15, segs=8),
                                       cyl(bm, 0.14, 0.35, m @ M((0, 0, 0.45)), r2=0.12, segs=6)))
    part(f"v{v}_rim", e.m("clay", 0.3), lambda bm: cyl(bm, 0.19, 0.08, m @ M((0, 0, 0.8)), segs=6))
    part(f"v{v}_mouth", e.m("dark", 0.35), lambda bm: cyl(bm, 0.12, 0.02, m @ M((0, 0, 0.88)), segs=6))
    part(f"v{v}_shard0", tc, lambda bm: box(bm, (0.4, 0.06, 0.32)), loc=(-0.85, -0.25, 0), rot=(0.5, 0.2, 0.4))
    part(f"v{v}_shard1", e.m("clay", 0.3), lambda bm: box(bm, (0.3, 0.3, 0.05)), loc=(-0.6, -0.6, 0), rot=(0.15, 0.1, 0.7))
    tuft(e, v, n=4, h=0.35, seed=61, x=0.6, y=0.3)


def hay_bale(e, v):
    hay = e.m("thatch", 0.4)
    part(f"v{v}_bale", hay, lambda bm: box(bm, (1.7, 1.0, 0.85)), rot=(0, 0, 0.15))
    part(f"v{v}_top", e.m(mix(lp.PAL["thatch"], 0xFFF0C0, 0.15), 0.4), lambda bm: box(bm, (1.6, 0.9, 0.06), M((0, 0, 0.85))), rot=(0, 0, 0.15))
    for k, x in enumerate((-0.45, 0.45)):
        part(f"v{v}_band{k}", e.m("rope", 0.3), lambda bm, x=x: box(bm, (0.08, 1.04, 0.93), M((x, 0, -0.02))), rot=(0, 0, 0.15))
    tuft(e, v, n=5, h=0.4, seed=71, x=-0.85, y=-0.5)


def fence(e, v):
    wd, w = e.m("wood_dark", 0.2), e.m("wood", 0.2)
    for k, x in enumerate((-1.0, 0.1, 1.0)):
        part(f"v{v}_post{k}", wd, lambda bm: cyl(bm, 0.1, 1.15, r2=0.08, segs=5), loc=(x, 0.1 * k, 0), rot=(0, 0.08 * (k - 1), 0))
    for k, z in enumerate((0.45, 0.85)):
        part(f"v{v}_rail{k}", w, lambda bm, z=z: stick(bm, (-1.12, 0.0, z - 0.04 * k), (1.12, 0.2, z + 0.06), 0.07, segs=5))
    tuft(e, v, n=6, h=0.45, seed=72, x=-0.95, y=-0.1)
    tuft(e, v, n=4, h=0.35, seed=73, x=0.6, y=-0.05)


def cannonballs(e, v):
    iron = e.m("iron", 0.25)
    r = 0.3
    pos = [(x, y, r) for x in (-r, r) for y in (-r, r)] + [(-3 * r, -r, r), (-3 * r, r, r)] + [(0, 0, r + 0.42), (-2 * r, 0, r + 0.42)]
    for k, p in enumerate(pos):
        part(f"v{v}_ball{k}", iron, lambda bm: ball(bm, r, segs=10), loc=(p[0] + 0.3, p[1], p[2] - 0.05))
    tuft(e, v, n=4, h=0.35, seed=81, x=0.95, y=-0.3)


def crate(e, v):
    oak, edge = e.m("oak", 0.2), e.m(mix(lp.PAL["oak"], 0x000000, 0.3), 0.15)
    s = 1.2
    part(f"v{v}_box", oak, lambda bm: box(bm, (s, s, s)), rot=(0, 0, 0.3))
    def frame(bm):
        for x in (-s / 2, s / 2):
            for y in (-s / 2, s / 2):
                box(bm, (0.12, 0.12, s + 0.02), M((x, y, -0.01)))
        for z in (0.0, s - 0.1):
            for y in (-s / 2, s / 2):
                box(bm, (s, 0.12, 0.12), M((0, y, z)))
            for x in (-s / 2, s / 2):
                box(bm, (0.12, s, 0.12), M((x, 0, z)))
        box(bm, (0.12, 0.04, s * 1.3), M((0, -s / 2 - 0.02, 0.15), (0, 0.78, 0)))  # diagonal brace, front
    part(f"v{v}_frame", edge, frame, rot=(0, 0, 0.3))
    tuft(e, v, n=5, h=0.4, seed=82, x=-0.75, y=-0.55)


def coal_heap(e, v):
    coal = e.m(mix(lp.PAL["coal"], 0x60605A, 0.3), 0.2)
    coal_hi = e.m(mix(lp.PAL["coal"], 0x80807A, 0.45), 0.2)
    part(f"v{v}_heap", coal, lambda bm: rock(bm, 1.1, M(scale=(1, 0.8, 1.0)), seed=91, squash=0.6, jitter=0.15), loc=(0, 0, 0.05))
    for k, (x, y, r) in enumerate([(0.95, -0.4, 0.18), (-0.9, -0.45, 0.14), (0.3, -0.85, 0.12), (-0.25, 0.1, 0.25)]):
        z = 0.06 if k < 3 else 0.62
        part(f"v{v}_lump{k}", coal_hi if k % 2 else coal, lambda bm, r=r, k=k: rock(bm, r, seed=92 + k), loc=(x, y, z))


def rail_scrap(e, v):
    rust = e.m("rust", 0.25)
    def rail(bm):
        box(bm, (2.1, 0.22, 0.05))
        box(bm, (2.1, 0.07, 0.2), M((0, 0, 0.05)))
        box(bm, (2.1, 0.16, 0.08), M((0, 0, 0.22)))
    part(f"v{v}_sleeper", e.m("oak", 0.25), lambda bm: box(bm, (0.45, 1.6, 0.18)), loc=(-0.2, 0, 0), rot=(0, 0, 0.15))
    part(f"v{v}_rail0", rust, rail, loc=(0, -0.3, 0.18), rot=(0, 0.06, 0.3))
    part(f"v{v}_rail1", e.m(mix(lp.PAL["rust"], 0x504840, 0.4), 0.25), rail, loc=(0.15, 0.45, 0.0), rot=(0, 0, -0.45))
    tuft(e, v, n=5, h=0.4, seed=101, x=0.95, y=-0.4)


def barrel(e, v):
    steel = e.m(mix(lp.PAL["rust"], lp.PAL["concrete"], 0.35), 0.25)
    band = e.m("soot", 0.3)
    part(f"v{v}_barrel", steel, lambda bm: cyl(bm, 0.5, 1.2, segs=9))
    for k, z in enumerate((0.25, 0.9)):
        part(f"v{v}_band{k}", band, lambda bm, z=z: cyl(bm, 0.53, 0.08, M((0, 0, z)), segs=9))
    part(f"v{v}_lid", e.m(mix(lp.PAL["concrete"], lp.PAL["rust"], 0.3), 0.2), lambda bm: cyl(bm, 0.44, 0.03, M((0, 0, 1.2)), segs=9))
    part(f"v{v}_rust", e.m("rust", 0.25), lambda bm: rock(bm, 0.2, seed=111, squash=0.4), loc=(0.6, -0.3, 0.02))
    tuft(e, v, n=5, h=0.4, seed=112, x=-0.55, y=-0.35)


PROPS = {"stone": [log, bones], "bronze": [dry_shrub, amphora], "medieval": [hay_bale, fence],
         "gunpowder": [cannonballs, crate], "industrial": [coal_heap, rail_scrap, barrel]}


def build_large(e):
    builders = [bush, boulder] + PROPS[e.era]
    for v, b in enumerate(builders):
        b(e, v)
    return len(builders)


def show_variant(state, i, n):
    for ob in lp._model_objects():
        ob.hide_render = not ob.name.startswith(f"v{i}_")


lp.setup()
eras = [lp.args()["era"]] if "era" in lp.args() else lp.MAP_ERAS
anchor = lp.CANVAS["deco"][1]
for era in eras:
    e = Era(era)
    sheets = []
    for asset_id, build, outline in (("decoSmall", build_small, SMALL_OUTLINE), ("decoLarge", build_large, LARGE_OUTLINE)):
        lp.clear()
        n = build(e)
        sheets.append((era, lp.render(era, "map", asset_id, {"idle": n}, show_variant, kind="deco", outline=outline), anchor))
    lp.contact_sheet(sheets, lp.PREVIEW / "map" / f"deco-{era}.png")
