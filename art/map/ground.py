"""Last Bastion: map ground tile `ground` (all eras). 256 x 256 game px, top-down, opaque, seamless in x and y.

A jittered, triangulated turf surface (flat shading shows the facets) in three close grass tones laid out by
low-frequency periodic noise, plus small flat details per era (tufts, dirt, pebbles, cinders) scattered evenly
so no single feature marks the repeat. After a first render the grass colours are scaled so the rendered mean
lands on THEME[era]["grass"] (units and towers were tuned against that colour).

  blender -b --factory-startup --python-exit-code 1 --python art/map/ground.py [-- era=bronze]
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import bmesh
import bpy
import numpy as np
import lowpoly as lp
from lowpoly import M, ball, cyl, mat

lp.setup()
P = lp.GROUND_TILE / 16          # tile period in BU (16)
N = 24                           # grid cells per side (~10.7 game px)
AMP = 0.2                        # relief height (BU): enough slope for visible facets

# Per era: tone offsets (light, dark) around grass, detail colours and counts.
ERAS = {
    "stone": dict(dirt=0x6E5A3A, dirt_n=4, dirt_mix=0.5, tuft=0x5E8A45, tufts=70, pebble="rock", pebbles=14, flower=0xB8C49A, flowers=14),
    "bronze": dict(dirt=0xA08A55, dirt_n=6, dirt_r=1.3, dirt_mix=0.6, tuft=0x9A9050, tufts=45, pebble="rock_light", pebbles=22, flower=None, flowers=0),
    "medieval": dict(dirt=0x6A5A3C, dirt_n=4, dirt_mix=0.5, tuft=0x52823F, tufts=60, pebble="stone", pebbles=12, flower=0xA8B890, flowers=8),
    "gunpowder": dict(dirt=0x7A6A48, dirt_n=7, dirt_r=1.2, dirt_mix=0.4, tuft=0x6A8648, tufts=45, pebble="stone", pebbles=16, flower=None, flowers=0),
    "industrial": dict(dirt=0x4E4C3A, dirt_mix=0.1, dirt_n=9, dirt_r=1.6, tuft=0x6A7258, tufts=30, pebble="coal", pebbles=40, flower=None, flowers=0),
}


def mix(a, b, f):
    """sRGB hex a blended towards b by f."""
    return sum(int((a >> s & 255) * (1 - f) + (b >> s & 255) * f) << s for s in (16, 8, 0))


def shade(h, f):
    """Scale an sRGB hex colour by f."""
    return sum(min(255, int((h >> s & 255) * f)) << s for s in (16, 8, 0))


def noise(x, y, waves):
    """Periodic noise: sum of sines with integer frequencies over the tile."""
    return sum(a * math.sin(2 * math.pi * (kx * x + ky * y) / P + ph) for a, kx, ky, ph in waves)


def waves(rng, n, kmax):
    """n periodic waves; frequencies of 3+ per tile, so no single broad band shows the repeat."""
    out = []
    while len(out) < n:
        kx, ky = rng.randint(-kmax, kmax), rng.randint(1, kmax)
        if abs(kx) + ky >= 3:
            out.append((1 / (1 + abs(kx) + ky), kx, ky, rng.uniform(0, 6.3)))
    return out


def build_era(era):
    cfg = ERAS[era]
    rng = random.Random(era)
    t = lp.THEME[era]
    tones = [mat(f"{era}_g{k}", c) for k, c in enumerate((shade(t["grass"], 1.06), t["grass"], mix(t["grass"], t["grass_dark"], 0.75)))]
    dirt = mat(f"{era}_dirt", mix(cfg["dirt"], t["grass_dark"], cfg.get("dirt_mix", 0.25)))
    mats = tones + [dirt]

    hw, tw = waves(rng, 8, 4), waves(rng, 12, 5)
    jit = {(i, j): (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3)) for i in range(N) for j in range(N)}
    diag = {(i, j): rng.random() < 0.5 for i in range(N) for j in range(N)}
    face_r = {(i, j, k): rng.random() for i in range(N) for j in range(N) for k in range(2)}
    dirt_c = [(x, y, rng.uniform(0.35, 0.7) * cfg.get("dirt_r", 1)) for x, y in spread(rng, cfg["dirt_n"])]
    c = P / N

    def vert(i, j):
        jx, jy = jit[(i % N, j % N)]
        x, y = (i + jx) * c, (j + jy) * c
        return x, y, AMP * noise(x, y, hw)

    def dist_dirt(x, y):
        """Distance to the nearest dirt patch (periodic), in patch radii."""
        best = 9
        for px, py, r in dirt_c:
            dx = (x - px + P / 2) % P - P / 2
            dy = (y - py + P / 2) % P - P / 2
            best = min(best, math.hypot(dx, dy * 1.3) / r)
        return best

    def turf(dx, dy):
        bm = bmesh.new()
        vs = {(i, j): bm.verts.new((v[0] - P / 2 + dx, v[1] - P / 2 + dy, v[2]))
              for i in range(N + 1) for j in range(N + 1) for v in [vert(i, j)]}
        for i in range(N):
            for j in range(N):
                a, b, cc, d = vs[(i, j)], vs[(i + 1, j)], vs[(i + 1, j + 1)], vs[(i, j + 1)]
                tris = [(a, b, cc), (a, cc, d)] if diag[(i, j)] else [(a, b, d), (b, cc, d)]
                for k, tri in enumerate(tris):
                    f = bm.faces.new(tri)
                    cx = sum(v.co.x for v in tri) / 3 + P / 2 - dx
                    cy = sum(v.co.y for v in tri) / 3 + P / 2 - dy
                    n = noise(cx, cy, tw) + 0.5 * (face_r[(i, j, k)] - 0.5)
                    idx = 0 if n > 0.55 else 2 if n < -0.45 else 1
                    dd = dist_dirt(cx, cy)
                    if dd < 0.7 or (dd < 1.1 and face_r[(i, j, k)] < 0.5):
                        idx = 3
                    f.material_index = idx
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new("turf")
        bm.to_mesh(me)
        bm.free()
        for m_ in mats:
            me.materials.append(m_)
        ob = bpy.data.objects.new("turf", me)
        bpy.context.scene.collection.objects.link(ob)

    lp.periodic(turf, P, P)

    # Small details: positions drawn once, copied into the neighbour tiles so shadows wrap.
    tufts = [(x, y, rng.uniform(0, 6.3), rng.uniform(0.8, 1.2)) for x, y in spread(rng, cfg["tufts"])]
    pebbles = [(x, y, rng.uniform(0, 6.3), rng.uniform(0.07, 0.13)) for x, y in spread(rng, cfg["pebbles"])]
    flowers = [(x, y) for x, y in spread(rng, cfg["flowers"])]
    tm, pm = mat(f"{era}_tuft", cfg["tuft"]), mat(cfg["pebble"])
    fm = mat(f"{era}_flower", cfg["flower"]) if cfg["flower"] else None

    def z_at(x, y):
        return AMP * noise(x, y, hw) + 0.01

    def details(dx, dy):
        bm = bmesh.new()
        for x, y, a, s in tufts:
            for b in range(3):  # three low blades
                ang = a + b * 2.1
                ox, oy = 0.09 * math.cos(ang), 0.09 * math.sin(ang)
                cyl(bm, 0.09 * s, 0.2 * s, M((x - P / 2 + dx + ox, y - P / 2 + dy + oy, z_at(x, y) - 0.03),
                                                 (0.5 * math.sin(ang), -0.5 * math.cos(ang), 0)), r2=0, segs=3)
        obj("tufts", tm, bm)
        bm = bmesh.new()
        for x, y, a, r in pebbles:
            ball(bm, r, M((x - P / 2 + dx, y - P / 2 + dy, z_at(x, y) - 0.02), (0, 0, a), (1.3, 1, 0.45)))
        obj("pebbles", pm, bm)
        if fm:
            bm = bmesh.new()
            for x, y in flowers:
                cyl(bm, 0.06, 0.04, M((x - P / 2 + dx, y - P / 2 + dy, z_at(x, y))), segs=5)
            obj("flowers", fm, bm)

    lp.periodic(details, P, P)
    return tones


def spread(rng, n):
    """n points spread on a jittered grid (even density: no clump marks the repeat)."""
    k = max(1, math.ceil(math.sqrt(n)))
    pts = [((i + rng.random()) * P / k, (j + rng.random()) * P / k) for i in range(k) for j in range(k)]
    rng.shuffle(pts)
    return pts[:n]


def obj(name, material, bm):
    """Object from a finished bmesh (frees it)."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))


def mean_srgb(rgba):
    return rgba[..., :3].reshape(-1, 3).mean(axis=0) * 255


era_arg = lp.args().get("era")
for era in [era_arg] if era_arg else lp.MAP_ERAS:
    lp.clear()
    tones = build_era(era)
    target = np.array([(lp.THEME[era]["grass"] >> s & 255) for s in (16, 8, 0)], dtype=float)
    for _ in range(4):  # calibrate: scale the grass tones so the rendered mean hits the theme grass
        frame = lp.render_tile(era, "ground", (lp.GROUND_TILE, lp.GROUND_TILE))
        got = mean_srgb(frame)
        if np.abs(got - target).max() <= 3:
            break
        gain = (target / np.maximum(got, 1)) ** 2.2  # sRGB ratio -> linear
        for m_ in tones:
            p = m_.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
            p.default_value = tuple(min(1.0, v * g) for v, g in zip(p.default_value[:3], gain)) + (1.0,)
    lp.tile_sheet([frame], lp.PREVIEW / "map" / f"ground-{era}.png", era=era)
