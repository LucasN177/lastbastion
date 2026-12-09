"""Last Bastion: 3D bastion per era -> baked textures, .blend and GLB models the game renders live.

Run (Blender 5.2, from the repo root):
  blender -b --factory-startup --python-exit-code 1 --python art/bastion/bastion.py -- style=realistic

style = realistic | lowpoly | toon (geometry detail and texture look; the shading is done in the game). Writes
  art/bastion/textures/*.jpg          procedural textures baked to images (used by the model)
  art/bastion/bastion.blend           the model, one collection per era
  public/models/bastion-<era>.glb     one model per era for src/ui/bastion3d.ts
Node names the game animates: flag*, pennant*, banner*, hide* (waving cloth, uv.x = distance from the pole),
fire*/flame* (flicker, light, smoke), floor* (faded into the map grass).
The gate threshold is the world origin; the compound extends behind it (+Y).
"""
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

ARGS = dict(a.split("=", 1) for a in sys.argv[sys.argv.index("--") + 1 :]) if "--" in sys.argv else {}
STYLE = ARGS.get("style", "realistic")
ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "art" / "bastion"
TEX = ART / "textures"
MODELS = ROOT / "public" / "models"

STYLES = {
    # tex_px: texture size; detail: noise octaves; contrast: 1 = full texture, 0 = flat tint
    "realistic": dict(tex_px=512, detail=6.0, contrast=1.0, sat=1.0, segs=10, bevel=0.03, smooth=True),
    "lowpoly": dict(tex_px=256, detail=0.0, contrast=0.18, sat=1.5, segs=6, bevel=0.0, smooth=False),
    "toon": dict(tex_px=256, detail=1.0, contrast=0.3, sat=1.2, segs=14, bevel=0.0, smooth=True),
}
S = STYLES[STYLE]
ERAS = ["stone", "bronze", "medieval"]
rng = random.Random(7)


# ----------------------------------------------------------------- textures

def hexcol(h, a=1.0):
    return ((h >> 16 & 255) / 255) ** 2.2, ((h >> 8 & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2, a


class G:
    """Tiny node-graph builder: every method returns an output socket."""

    def __init__(self, nt):
        self.nt = nt

    def node(self, kind, **props):
        n = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def link(self, a, b):
        self.nt.links.new(a, b)

    def map(self, vec, scale):
        m = self.node("ShaderNodeMapping")
        self.link(vec, m.inputs["Vector"])
        m.inputs["Scale"].default_value = scale
        return m.outputs[0]

    def noise(self, vec, scale, detail=None, rough=0.55, dist=0.0):
        n = self.node("ShaderNodeTexNoise")
        self.link(vec, n.inputs["Vector"])
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = S["detail"] if detail is None else detail
        n.inputs["Roughness"].default_value = rough
        n.inputs["Distortion"].default_value = dist
        return n.outputs["Fac"]

    def ramp(self, fac, stops):
        r = self.node("ShaderNodeValToRGB")
        self.link(fac, r.inputs["Fac"])
        els = r.color_ramp.elements
        while len(els) < len(stops):
            els.new(0.5)
        for el, (pos, col) in zip(els, stops):
            el.position, el.color = pos, hexcol(col)
        return r.outputs["Color"]

    def mix(self, fac, a, b, blend="MIX"):
        m = self.node("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for sock, val in ((m.inputs[0], fac), (m.inputs[6], a), (m.inputs[7], b)):
            if isinstance(val, (int, float)):
                sock.default_value = val
            elif isinstance(val, tuple):
                sock.default_value = val
            else:
                self.link(val, sock)
        return m.outputs[2]

    def wave(self, vec, scale, dist, direction="X", detail=None):
        w = self.node("ShaderNodeTexWave", bands_direction=direction)
        self.link(vec, w.inputs["Vector"])
        w.inputs["Scale"].default_value = scale
        w.inputs["Distortion"].default_value = dist
        w.inputs["Detail"].default_value = S["detail"] if detail is None else detail
        return w.outputs["Fac"]

    def brick(self, vec, c1, c2, mortar, scale, mortar_size, width, height, offset=0.5):
        b = self.node("ShaderNodeTexBrick", offset=offset)
        self.link(vec, b.inputs["Vector"])
        for name, val in (("Color1", c1), ("Color2", c2), ("Mortar", mortar)):
            if isinstance(val, tuple):
                b.inputs[name].default_value = val
            else:
                self.link(val, b.inputs[name])
        b.inputs["Scale"].default_value = scale
        b.inputs["Mortar Size"].default_value = mortar_size
        b.inputs["Mortar Smooth"].default_value = 0.3
        b.inputs["Brick Width"].default_value = width
        b.inputs["Row Height"].default_value = height
        return b.outputs["Color"]

    def voronoi(self, vec, scale):
        v = self.node("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE")
        self.link(vec, v.inputs["Vector"])
        v.inputs["Scale"].default_value = scale
        return v.outputs["Distance"]


def stones(g, uv, dark, light, mortar, scale, w, h, offset=0.5):
    """Brick pattern whose bricks carry their own noise."""
    n = g.noise(uv, 9, rough=0.6)
    return g.brick(uv, g.ramp(n, [(0.3, dark), (0.7, light)]), g.ramp(g.noise(uv, 13), [(0.3, light), (0.75, dark)]), hexcol(mortar), scale, 0.018, w, h, offset)


# Each texture: (tile size in metres, flat tint for low-contrast styles, graph builder on the UV socket)
TEXTURES = {
    "bark": (1.0, 0x6B4A2B, lambda g, uv: g.ramp(g.mix(0.35, g.wave(uv, 6, 9), g.noise(uv, 30)), [(0.2, 0x3B2614), (0.55, 0x6B4A2B), (0.85, 0x8D6A45)])),
    "planks": (1.5, 0x8A6239, lambda g, uv: g.mix(0.5, g.brick(g.map(uv, (1, 1, 1)), hexcol(0x8A6239), hexcol(0x6E4A27), hexcol(0x2E1D0E), 4, 0.012, 3.5, 0.22, 0.37),
                                                        g.ramp(g.wave(g.map(uv, (1, 8, 1)), 3, 6, "Y"), [(0.2, 0x5A3C1E), (0.8, 0x9C7447)]), "MULTIPLY")),
    "thatch": (1.2, 0xB08A4A, lambda g, uv: g.ramp(g.mix(0.5, g.wave(uv, 22, 14), g.noise(g.map(uv, (12, 0.6, 1)), 6)), [(0.1, 0x5E4320), (0.5, 0xA7813F), (0.9, 0xD8B66A)])),
    "daub": (1.5, 0x8C6E4E, lambda g, uv: g.ramp(g.mix(0.5, g.noise(uv, 5), g.voronoi(uv, 6)), [(0.15, 0x5E4630), (0.6, 0x8C6E4E), (0.95, 0xA88B66)])),
    "dirt": (3.0, 0x6E5537, lambda g, uv: g.ramp(g.mix(0.4, g.noise(uv, 4), g.noise(uv, 40)), [(0.25, 0x4E3B25), (0.6, 0x6E5537), (0.85, 0x8A7050)])),
    "rock": (1.0, 0x77736B, lambda g, uv: g.ramp(g.mix(0.5, g.noise(uv, 8), g.voronoi(uv, 4)), [(0.1, 0x45423C), (0.6, 0x77736B), (0.95, 0x9C978C)])),
    "bone": (0.6, 0xE6DCC2, lambda g, uv: g.ramp(g.wave(uv, 4, 3, "Y"), [(0.2, 0xBFB08C), (0.8, 0xF2EAD6)])),
    "hide": (1.0, 0x9A7651, lambda g, uv: g.ramp(g.noise(uv, 6, dist=1.5), [(0.2, 0x6E5034), (0.8, 0xB8946A)])),
    "mudbrick": (2.0, 0xB89462, lambda g, uv: stones(g, uv, 0x9C7A4C, 0xC9A774, 0xD8C29A, 5, 0.5, 0.18)),
    "plaster": (2.0, 0xCDB58A, lambda g, uv: g.ramp(g.mix(0.6, g.noise(uv, 3), g.noise(uv, 25)), [(0.2, 0xAE9469), (0.75, 0xD9C49B)])),
    "stonewall": (2.0, 0x8F8A80, lambda g, uv: stones(g, uv, 0x6A665E, 0xA29C90, 0x4A463F, 5, 0.42, 0.24)),
    "cobble": (2.0, 0x7E786C, lambda g, uv: g.ramp(g.voronoi(uv, 9), [(0.0, 0x3E3A33), (0.12, 0x6A655B), (0.5, 0x8F897C)])),
    "glaze": (2.0, 0x2A5FB8, lambda g, uv: stones(g, uv, 0x1C4A9A, 0x3A78D0, 0xD8C29A, 5, 0.5, 0.18)),
    "slate": (1.5, 0x4A5563, lambda g, uv: stones(g, uv, 0x38414D, 0x5B6878, 0x1E232A, 8, 0.25, 0.14)),
    "rooftile": (1.5, 0x9A4A2E, lambda g, uv: stones(g, uv, 0x7E3820, 0xB25A38, 0x4A2214, 8, 0.2, 0.12)),
    "cloth": (0.8, 0xDDDDDD, lambda g, uv: g.ramp(g.mix(0.5, g.wave(uv, 40, 0), g.noise(uv, 8)), [(0.3, 0xB8B8B8), (0.8, 0xF4F4F4)])),
    "leaf": (0.8, 0x4E7A2E, lambda g, uv: g.ramp(g.wave(uv, 18, 5), [(0.2, 0x2E5218), (0.8, 0x6E9A3E)])),
}


def bake_textures():
    """Bake each procedural graph to an image file; the model only uses the images."""
    TEX.mkdir(parents=True, exist_ok=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 1
    me = bpy.data.meshes.new("bake_plane")
    bm = bmesh.new()
    bm.loops.layers.uv.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5, calc_uvs=True)
    bm.to_mesh(me)
    bm.free()
    plane = bpy.data.objects.new("bake_plane", me)
    sc.collection.objects.link(plane)
    px = S["tex_px"]
    for name, (_tile, tint, build) in TEXTURES.items():
        mat = bpy.data.materials.new(f"bake_{name}")
        nt = mat.node_tree
        nt.nodes.clear()
        g = G(nt)
        uv = g.node("ShaderNodeTexCoord").outputs["UV"]
        col = build(g, uv)
        col = g.mix(S["contrast"], hexcol(tint), col)
        hsv = g.node("ShaderNodeHueSaturation")
        hsv.inputs["Saturation"].default_value = S["sat"]
        g.link(col, hsv.inputs["Color"])
        emit = g.node("ShaderNodeEmission")
        g.link(hsv.outputs[0], emit.inputs["Color"])
        g.link(emit.outputs[0], g.node("ShaderNodeOutputMaterial").inputs["Surface"])
        img = bpy.data.images.new(name, px, px)
        tex = g.node("ShaderNodeTexImage", image=img)
        nt.nodes.active = tex
        me.materials.clear()
        me.materials.append(mat)
        with bpy.context.temp_override(object=plane, active_object=plane, selected_objects=[plane]):
            assert bpy.ops.object.bake(type="EMIT", margin=0) == {"FINISHED"}
        img.filepath_raw = str(TEX / f"{name}.jpg")
        img.file_format = "JPEG"
        img.save(quality=88)
        bpy.data.images.remove(img)
        bpy.data.materials.remove(mat)
    bpy.data.objects.remove(plane)
    bpy.data.meshes.remove(me)


# ---------------------------------------------------------------- materials

MATS = {}


def material(name, tex=None, tint=0xFFFFFF, rough=0.85, metal=0.0, emit=0.0, bump=0.0):
    """glTF-ready: image texture on UV (box-projected in obj()) times a tint, or a flat colour; emit for fire."""
    if name in MATS:
        return MATS[name]
    mat = bpy.data.materials.new(name)
    mat["tile"] = TEXTURES[tex][0] if tex else 1.0
    nt = mat.node_tree
    nt.nodes.clear()
    g = G(nt)
    p = g.node("ShaderNodeBsdfPrincipled")
    g.link(p.outputs[0], g.node("ShaderNodeOutputMaterial").inputs["Surface"])
    p.inputs["Base Color"].default_value = hexcol(tint)
    if tex:
        it = g.node("ShaderNodeTexImage", image=bpy.data.images.load(f"//textures/{tex}.jpg", check_existing=True))
        g.link(it.outputs["Color"], p.inputs["Base Color"])
        if tint != 0xFFFFFF:  # exported as baseColorFactor
            g.link(g.mix(1.0, it.outputs["Color"], hexcol(tint), "MULTIPLY"), p.inputs["Base Color"])
    if emit:
        p.inputs["Emission Color"].default_value = hexcol(tint)
        p.inputs["Emission Strength"].default_value = emit
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    MATS[name] = mat
    return mat


def mats():
    m = material
    return dict(
        bark=m("bark", "bark"), planks=m("planks", "planks"), thatch=m("thatch", "thatch"), daub=m("daub", "daub"),
        dirt=m("dirt", "dirt", bump=0.4), rock=m("rock", "rock", bump=0.5), bone=m("bone", "bone", rough=0.5), hide=m("hide", "hide"),
        mudbrick=m("mudbrick", "mudbrick", bump=0.5), plaster=m("plaster", "plaster"), glaze=m("glaze", "glaze", rough=0.3), stonewall=m("stonewall", "stonewall", bump=0.6),
        cobble=m("cobble", "cobble", bump=0.6), slate=m("slate", "slate", rough=0.6, bump=0.5), rooftile=m("rooftile", "rooftile", bump=0.5),
        red=m("cloth_red", "cloth", 0xB0201A), blue=m("cloth_blue", "cloth", 0x2E5AA8), cream=m("cloth_cream", "cloth", 0xE8DCC0),
        gold=m("cloth_gold", "cloth", 0xE0B040), leaf=m("leaf", "leaf"),
        team=m("cloth_team", "cloth", 0x64B5F6),  # DESIGN.md 7.3: own side wears team blue (flags, pennants)
        bronze=m("bronze", tint=0xC08040, rough=0.35, metal=1.0), iron=m("iron", tint=0x3A3C40, rough=0.5, metal=0.9),
        dark=m("dark", tint=0x120C08, rough=1.0), fire=m("fire", tint=0xFF7A1A, emit=3.0), flame=m("flame", tint=0xFFD060, emit=5.0),
    )


# ---------------------------------------------------------------- geometry

COLL = None


def M(loc=(0, 0, 0), rot=(0, 0, 0), scale=None):
    m = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    return m @ Matrix.Diagonal((*scale, 1)) if scale else m


def cyl(bm, r, h, m, r2=None, segs=None, smooth=True):
    """Cylinder/cone with its base at the local origin, axis +Z."""
    ret = bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs or S["segs"], radius1=r,
                                radius2=r if r2 is None else r2, depth=h, matrix=m @ Matrix.Translation((0, 0, h / 2)))
    if smooth and S["smooth"]:
        for f in {f for v in ret["verts"] for f in v.link_faces}:
            f.normal_update()
            f.smooth = abs(f.normal.z) < 0.9
    return ret


def box(bm, size, m):
    """Box with its base centred on the local origin."""
    bmesh.ops.create_cube(bm, size=1.0, matrix=m @ Matrix.Translation((0, 0, size[2] / 2)) @ Matrix.Diagonal((*size, 1)))


def ball(bm, r, m, segs=None):
    s = max(6, segs or S["segs"])
    ret = bmesh.ops.create_uvsphere(bm, u_segments=s, v_segments=max(4, s // 2), radius=r, matrix=m)
    if S["smooth"]:
        for f in {f for v in ret["verts"] for f in v.link_faces}:
            f.smooth = True


def prism(bm, w, d, h, m):
    """Gable roof: triangle w wide, h high, extruded d along Y, base centred at the origin."""
    pts = [(-w / 2, 0), (w / 2, 0), (0, h)]
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-d / 2, d / 2) for x, z in pts]
    bm.faces.new(vs[:3][::-1])
    bm.faces.new(vs[3:])
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((vs[i], vs[j], vs[3 + j], vs[3 + i]))


def flag(bm, w, h, m, waves=1.5, amp=0.12, segs=10):
    """Waving cloth hanging from a pole along +X from the local origin, top edge at z=0."""
    uv = bm.loops.layers.uv.verify()
    ret = bmesh.ops.create_grid(bm, x_segments=segs, y_segments=3, size=0.5)
    for f in {f for v in ret["verts"] for f in v.link_faces}:
        for lp in f.loops:
            lp[uv].uv = (lp.vert.co.x + 0.5, lp.vert.co.y + 0.5)  # u = distance from the pole, for the wave in the game
    for v in ret["verts"]:
        x, z = (v.co.x + 0.5) * w, (v.co.y - 0.5) * h
        v.co = m @ Vector((x, amp * (x / w) * math.sin(x / w * waves * math.tau), z))


def obj(name, mat, build, bevel=True):
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)  # outward normals: shading and the toon outline need them
    if not bm.loops.layers.uv:
        box_uv(bm, mat["tile"])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    COLL.objects.link(ob)
    if bevel and S["bevel"]:
        mod = ob.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments, mod.limit_method, mod.angle_limit = S["bevel"], 1, "ANGLE", math.radians(60)
    return ob


def box_uv(bm, tile):
    """Box projection into UVs (what the texture used to get from Object coordinates); glTF needs UVs."""
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = ((1, 2), (0, 2), (0, 1))[ax]
        for lp in f.loops:
            lp[uv].uv = (lp.vert.co[a] / tile, lp.vert.co[b] / tile)


def merlons_line(bm, p0, p1, z, w=0.4, h=0.45, depth=0.35, gap=0.35):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    n = max(1, int((d.length + gap) / (w + gap)))
    step = d.length / n
    ang = math.atan2(d.y, d.x)
    for i in range(n):
        p = a + d.normalized() * (step * (i + 0.5))
        box(bm, (w, depth, h), M((p.x, p.y, z), (0, 0, ang)))


def merlons_ring(bm, c, r, z, n, w=0.38, h=0.45, depth=0.3):
    for i in range(n):
        a = i / n * math.tau
        box(bm, (w, depth, h), M((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, z), (0, 0, a + math.pi / 2)))


def fire(c, z, size=1.0):
    """Flames as emissive cones plus a warm point light."""
    obj("fire", MATS["fire"], lambda bm: [cyl(bm, 0.22 * size * rng.uniform(0.7, 1.1), 0.75 * size * rng.uniform(0.7, 1.2),
                                              M((c[0] + rng.uniform(-0.12, 0.12) * size, c[1] + rng.uniform(-0.12, 0.12) * size, z)), r2=0.0, segs=8)
                                          for _ in range(4)], bevel=False)
    obj("flame", MATS["flame"], lambda bm: cyl(bm, 0.12 * size, 0.45 * size, M((c[0], c[1], z)), r2=0.0, segs=8), bevel=False)


def torch(x, y, z):
    obj("torch_iron", MATS["iron"], lambda bm: [cyl(bm, 0.05, 0.5, M((x, y, z - 0.5))), cyl(bm, 0.14, 0.14, M((x, y, z)), r2=0.18)])
    fire((x, y), z + 0.1, 0.45)


def floor(radius_or_size, mat, round_=True):
    if round_:
        obj("floor", mat, lambda bm: cyl(bm, radius_or_size, 0.04, M((0, 4.6, 0)), segs=max(S["segs"] * 2, 24), smooth=False), bevel=False)
    else:
        w, d, cy = radius_or_size
        obj("floor", mat, lambda bm: box(bm, (w, d, 0.04), M((0, cy, 0))), bevel=False)


# ---------------------------------------------------------------- eras

def stone_age():
    """Palisade of sharpened logs, round thatched huts, a watch platform, fire pit and a mammoth-tusk gate."""
    c, R = Vector((0, 4.6)), 4.6
    floor(R - 0.1, MATS["dirt"])

    def palisade(bm):
        n = int(math.tau * R / 0.36)
        for i in range(n):
            a = i / n * math.tau
            if abs(math.atan2(math.sin(a + math.pi / 2), math.cos(a + math.pi / 2))) < 1.15 / R:
                continue  # gap for the gate
            r, h = rng.uniform(0.15, 0.19), rng.uniform(2.2, 2.8)
            m = M((c.x + math.cos(a) * R, c.y + math.sin(a) * R, -0.1), (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), a))
            cyl(bm, r, h, m)
            cyl(bm, r, 0.4, m @ M((0, 0, h)), r2=0.02)
        # binding rails inside
        for z in (0.9, 1.8):
            for i in range(n // 4):
                a0, a1 = i / (n // 4) * math.tau, (i + 1) / (n // 4) * math.tau
                if min(abs(math.sin((a + math.pi / 2) / 2)) for a in (a0, a1)) < 0.2:
                    continue
                p0 = c + Vector((math.cos(a0), math.sin(a0))) * (R - 0.25)
                p1 = c + Vector((math.cos(a1), math.sin(a1))) * (R - 0.25)
                d = p1 - p0
                cyl(bm, 0.06, d.length, M((p0.x, p0.y, z), (0, math.pi / 2, math.atan2(d.y, d.x))), segs=6)

    obj("palisade", MATS["bark"], palisade)

    def gate(bm):
        for x in (-1.15, 1.15):
            cyl(bm, 0.28, 4.0, M((x, 0, -0.1)))
            cyl(bm, 0.28, 0.4, M((x, 0, 3.9)), r2=0.05)
        cyl(bm, 0.18, 2.9, M((-1.45, 0, 3.55), (0, math.pi / 2, 0)))
        for x in (-0.45, 0.45):  # closed gate of lashed poles
            for k in range(5):
                cyl(bm, 0.09, 2.6 + 0.1 * (k % 2), M((x - 0.36 + k * 0.18, 0, 0)), segs=6)
        for z in (0.5, 2.0):
            box(bm, (1.8, 0.16, 0.14), M((0, -0.1, z)))

    obj("gate", MATS["bark"], gate)

    for side in (-1, 1):
        cu = bpy.data.curves.new("tusk", "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.22, max(1, S["segs"] // 6)
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(1)
        p0, p1 = sp.bezier_points
        p0.co, p0.handle_left, p0.handle_right = (side * 1.35, -0.15, 3.5), (side * 1.4, 0, 3.1), (side * 2.0, -0.3, 4.6)
        p1.co, p1.handle_left, p1.handle_right = (side * 0.25, -0.35, 5.2), (side * 0.75, -0.4, 5.6), (side * 0.0, -0.3, 5.0)
        p0.radius, p1.radius = 1.0, 0.25
        cu.materials.append(MATS["bone"])
        ob = bpy.data.objects.new("tusk", cu)
        COLL.objects.link(ob)
    obj("skull", MATS["bone"], lambda bm: [ball(bm, 0.32, M((0, -0.25, 3.85), scale=(1, 0.9, 0.85))),
                                            *[cyl(bm, 0.06, 0.55, M((sx * 0.18, -0.25, 4.0), (0, sx * 0.9, 0)), r2=0.01) for sx in (-1, 1)]])

    def huts(bm_walls, bm_roofs):
        for (x, y, r) in ((2.35, 5.6, 1.35), (-0.4, 7.4, 1.2)):
            cyl(bm_walls, r, 1.5, M((x, y, 0)))
            cyl(bm_roofs, r * 1.15, r * 1.5, M((x, y, 1.4)), r2=0.08)
            cyl(bm_roofs, 0.14, 0.45, M((x, y, 1.4 + r * 1.45)), r2=0.0)

    walls, roofs = bmesh.new(), bmesh.new()
    huts(walls, roofs)
    for name, bm, mat in (("hut_walls", walls, MATS["daub"]), ("hut_roofs", roofs, MATS["thatch"])):
        obj(name, mat, lambda b, src=bm: b.from_mesh(_tmp_mesh(src)))
    # doors of the huts, facing the fire
    obj("hut_doors", MATS["dark"], lambda bm: [box(bm, (0.6, 0.1, 0.95), M((x, y, 0), (0, 0, a))) for x, y, a in
                                                ((2.35 - 1.3, 5.25, math.radians(70)), (-0.25, 6.22, math.radians(5)))])

    def tower(bm):
        x0, y0 = -2.4, 5.6
        for dx in (-0.8, 0.8):
            for dy in (-0.8, 0.8):
                cyl(bm, 0.11, 3.6, M((x0 + dx, y0 + dy, 0), (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), 0)))
                cyl(bm, 0.07, 1.1, M((x0 + dx, y0 + dy, 3.7)))
        box(bm, (2.1, 2.1, 0.14), M((x0, y0, 3.6)))
        for y in (y0 - 0.9, y0 + 0.9):  # railing
            for z in (4.0, 4.4):
                cyl(bm, 0.05, 1.8, M((x0 - 0.9, y, z), (0, math.pi / 2, 0)), segs=6)
        for s in (-1, 1):  # ladder
            cyl(bm, 0.05, 3.9, M((x0 + 0.3 * s, y0 - 2.0, 0), (-0.45, 0, 0)), segs=6)
        for k in range(8):
            t = (k + 0.5) / 8
            box(bm, (0.7, 0.07, 0.07), M((x0, y0 - 2.0 + math.sin(0.45) * 3.9 * t, math.cos(0.45) * 3.9 * t)))

    obj("watchtower", MATS["bark"], tower)
    obj("watchtower_roof", MATS["thatch"], lambda bm: cyl(bm, 1.5, 1.2, M((-2.4, 5.6, 4.75)), r2=0.05))
    obj("pennant_pole", MATS["bark"], lambda bm: cyl(bm, 0.04, 1.3, M((-2.4, 5.6, 5.8)), segs=6))
    obj("pennant", MATS["team"], lambda bm: flag(bm, 0.9, 0.4, M((-2.4, 5.6, 6.95)), 1.0, 0.08, 8), bevel=False)

    def pit(bm):
        for i in range(9):
            a = i / 9 * math.tau
            ball(bm, 0.22, M((math.cos(a) * 0.62, 3.4 + math.sin(a) * 0.62, 0.08), (0, 0, a), (1, 1.2, 0.7)), segs=8)

    obj("stones", MATS["rock"], pit)
    obj("firewood", MATS["bark"], lambda bm: [cyl(bm, 0.07, 0.9, M((0, 3.4, 0.1), (math.pi / 2 - 0.25, 0, a)) @ M((0, 0, -0.45)), segs=6)
                                              for a in (0.3, 1.9, 3.5, 5.0)])
    fire((0, 3.4), 0.1, 1.0)

    def rack(bm):
        x, y = 2.6, 2.4
        for s in (-1, 1):
            cyl(bm, 0.06, 1.9, M((x + s * 0.8, y, 0)), segs=6)
        cyl(bm, 0.05, 1.8, M((x - 0.9, y, 1.8), (0, math.pi / 2, 0)), segs=6)
        for k in range(3):  # spears leaning together
            a = k / 3 * math.tau
            cyl(bm, 0.035, 2.4, M((-2.0 + math.cos(a) * 0.35, 2.4 + math.sin(a) * 0.35, 0), (math.sin(a) * 0.15, -math.cos(a) * 0.15, 0)), segs=5)

    obj("rack", MATS["bark"], rack)
    obj("hide", MATS["hide"], lambda bm: flag(bm, 1.5, 1.4, M((1.85, 2.42, 1.78)), waves=0.6, amp=0.06, segs=6), bevel=False)
    obj("spear_tips", MATS["rock"], lambda bm: [cyl(bm, 0.06, 0.25, M((-2.0 + math.cos(k / 3 * math.tau) * 0.35, 2.4 + math.sin(k / 3 * math.tau) * 0.35, 0),
                                                                           (math.sin(k / 3 * math.tau) * 0.15, -math.cos(k / 3 * math.tau) * 0.15, 0)) @ M((0, 0, 2.4)), r2=0.0, segs=5)
                                                 for k in range(3)])


def _tmp_mesh(bm):
    me = bpy.data.meshes.new("tmp")
    bm.to_mesh(me)
    bm.free()
    return me


def bronze_age():
    """Mud-brick compound: stepped parapets, gate towers with beam ends, a stepped temple, palm and awning."""
    W, D, H, T = 9.0, 8.4, 2.6, 0.6
    floor((W - 0.4, D - 0.4, D / 2), MATS["plaster"], round_=False)

    def walls(bm):
        box(bm, (T, D, H), M((-W / 2, D / 2, 0)))
        box(bm, (T, D, H), M((W / 2, D / 2, 0)))
        box(bm, (W, T, H), M((0, D, 0)))
        for s in (-1, 1):
            box(bm, (W / 2 - 1.0, T, H), M((s * (W / 4 + 0.5), 0, 0)))
        for s in (-1, 1):  # gate towers
            box(bm, (1.8, 1.8, 3.9), M((s * 1.9, 0.0, 0)))
            box(bm, (1.9, 1.9, 0.18), M((s * 1.9, 0.0, 3.9)))
        box(bm, (2.2, 1.2, 1.3), M((0, 0, 2.6)))  # above the gate
        for sx in (-1, 1):  # back corner towers
            box(bm, (1.6, 1.6, 3.4), M((sx * W / 2, D, 0)))
            box(bm, (1.7, 1.7, 0.16), M((sx * W / 2, D, 3.4)))
        # stepped parapet (Mesopotamian merlons)
        for p0, p1 in (((-W / 2, 1.0), (-W / 2, D - 0.9)), ((W / 2, 1.0), (W / 2, D - 0.9)), ((-W / 2 + 0.9, D), (W / 2 - 0.9, D)),
                       ((-W / 2, 0), (-2.9, 0)), ((2.9, 0), (W / 2, 0))):
            merlons_line(bm, p0, p1, H, 0.45, 0.35, T * 0.8, 0.3)
            merlons_line(bm, p0, p1, H + 0.35, 0.25, 0.2, T * 0.6, 0.5)
        for sx in (-1, 1):
            for p0, p1 in (((sx * 1.9 - 0.85, -0.85), (sx * 1.9 + 0.85, -0.85)), ((sx * 1.9 - 0.85, -0.85), (sx * 1.9 - 0.85, 0.85)),
                           ((sx * 1.9 + 0.85, -0.85), (sx * 1.9 + 0.85, 0.85))):
                merlons_line(bm, p0, p1, 4.08, 0.4, 0.4, 0.3, 0.25)

    obj("walls", MATS["mudbrick"], walls)

    def beams(bm):
        for sx in (-1, 1):
            for k in range(4):
                cyl(bm, 0.08, 0.5, M((sx * 1.9 - 0.6 + k * 0.4, -0.85, 3.3), (math.pi / 2, 0, 0)), segs=8)
            for k in range(3):
                cyl(bm, 0.07, 0.45, M((sx * W / 2 - 0.5 + k * 0.5, D - 0.75, 2.9), (math.pi / 2, 0, 0)), segs=8)
        cyl(bm, 0.14, 2.4, M((-1.2, -0.4, 2.55), (0, math.pi / 2, 0)))  # lintel
        for x in (-0.5, 0.5):  # closed doors
            box(bm, (0.98, 0.2, 2.55), M((x, 0, 0)))

    obj("beams", MATS["planks"], beams)
    obj("gate_bands", MATS["bronze"], lambda bm: [*[box(bm, (0.9, 0.26, 0.12), M((x, 0, z))) for x in (-0.5, 0.5) for z in (0.45, 1.95)],
                                                   *[ball(bm, 0.07, M((x, -0.13, z)), segs=8) for x in (-0.8, -0.2, 0.2, 0.8) for z in (0.9, 1.4)]])
    # glazed blue brick band with golden rosettes on the gate towers (Ishtar-gate style)
    obj("glaze", MATS["glaze"], lambda bm: [*[box(bm, (1.84, 1.84, 0.9), M((sx * 1.9, 0, 2.6))) for sx in (-1, 1)],
                                            box(bm, (2.24, 1.24, 0.5), M((0, 0, 3.0)))])
    obj("rosettes", MATS["bronze"], lambda bm: [cyl(bm, 0.13, 0.05, M((x, -0.92, 3.05), (math.pi / 2, 0, 0)), segs=10)
                                                for x in (-2.5, -1.9, -1.3, 1.3, 1.9, 2.5)])

    def temple(bm):
        x, y = 0.3, 5.7
        for w, d, z, h in ((4.2, 3.4, 0, 1.4), (3.2, 2.6, 1.4, 1.2), (2.2, 1.8, 2.6, 1.2)):
            box(bm, (w, d, h), M((x, y, z)))
        for k in range(8):  # stairs on the front
            box(bm, (1.0, 0.25, (k + 1) * 0.32), M((x, y - 1.7 - 0.125 - 0.25 * (7 - k), 0)))
        box(bm, (1.4, 1.2, 1.0), M((x, y + 0.1, 3.8)))

    obj("temple", MATS["mudbrick"], temple)
    obj("temple_door", MATS["dark"], lambda bm: box(bm, (0.5, 0.05, 0.7), M((0.3, 5.18, 3.8))), bevel=False)
    obj("braziers", MATS["bronze"], lambda bm: [part for x, y, z in ((-0.55, 5.7, 3.8), (1.15, 5.7, 3.8), (-3.0, -1.0, 0), (3.0, -1.0, 0))
                                                for part in ([cyl(bm, 0.06, 1.0, M((x + 0.12 * math.cos(a), y + 0.12 * math.sin(a), z), (0.12 * math.sin(a), -0.12 * math.cos(a), 0)), segs=6)
                                                              for a in (0, 2.1, 4.2)] + [cyl(bm, 0.15, 0.22, M((x, y, z + 0.95)), r2=0.32)])])
    for x, y, z in ((-0.55, 5.7, 3.8), (1.15, 5.7, 3.8), (-3.0, -1.0, 0), (3.0, -1.0, 0)):
        fire((x, y), z + 1.1, 0.55)

    def palm(bm_trunk, bm_leaf):
        x, y = -3.0, 2.2
        for k in range(7):
            cyl(bm_trunk, 0.2 - k * 0.012, 0.65, M((x + k * 0.06, y, k * 0.62)), r2=0.16 - k * 0.012)
        top = Vector((x + 0.42, y, 4.35))
        for k in range(9):
            a = k / 9 * math.tau
            for j in range(4):  # drooping frond of 4 segments
                t = j / 4
                p = top + Vector((math.cos(a) * 0.45 * j, math.sin(a) * 0.45 * j, 0.25 * j - 0.18 * j * j))
                box(bm_leaf, (0.55, 0.28 - 0.05 * j, 0.03), M(p, (0, 0.3 + 0.35 * t, a)))

    trunk, leaves = bmesh.new(), bmesh.new()
    palm(trunk, leaves)
    obj("palm_trunk", MATS["bark"], lambda b: b.from_mesh(_tmp_mesh(trunk)))
    obj("palm_leaves", MATS["leaf"], lambda b: b.from_mesh(_tmp_mesh(leaves)), bevel=False)

    def awning(bm):
        for dx in (-1.0, 1.0):
            for dy in (-0.7, 0.7):
                cyl(bm, 0.06, 2.0 if dy < 0 else 2.4, M((3.0 + dx, 2.4 + dy, 0)), segs=6)

    obj("awning_posts", MATS["planks"], awning)
    obj("awning", MATS["blue"], lambda bm: box(bm, (2.3, 1.7, 0.04), M((3.0, 2.4, 2.2), (0.22, 0, 0))), bevel=False)
    obj("pots", MATS["daub"], lambda bm: [part for x, y, s in ((2.5, 2.1, 1), (3.0, 2.5, 1.2), (3.5, 2.0, 0.9), (2.4, 2.8, 0.8))
                                           for part in (ball(bm, 0.28 * s, M((x, y, 0.28 * s)), segs=10), cyl(bm, 0.12 * s, 0.22 * s, M((x, y, 0.48 * s)), r2=0.16 * s, segs=10))])
    for sx in (-1, 1):
        obj("pole", MATS["planks"], lambda bm, sx=sx: cyl(bm, 0.05, 2.4, M((sx * 2.5, -0.5, 4.0)), segs=6))
        obj("pennant", MATS["team"], lambda bm, sx=sx: flag(bm, 1.2, 0.5, M((sx * 2.5, -0.5, 6.35)), 1.2, 0.1), bevel=False)


def medieval():
    """Stone castle: curtain wall, round corner towers with slate cones, gatehouse with portcullis, keep and hall."""
    W, D, H, T = 9.6, 8.8, 3.2, 0.7
    floor((W - 0.5, D - 0.5, D / 2), MATS["cobble"], round_=False)

    def walls(bm):
        box(bm, (T, D, H), M((-W / 2, D / 2, 0)))
        box(bm, (T, D, H), M((W / 2, D / 2, 0)))
        box(bm, (W, T, H), M((0, D, 0)))
        for s in (-1, 1):
            box(bm, (W / 2 - 1.9, T, H), M((s * (W / 4 + 0.95), 0, 0)))
        for p0, p1 in (((-W / 2 - T / 2 + 0.1, 1.2), (-W / 2 - T / 2 + 0.1, D - 1.2)), ((W / 2 + T / 2 - 0.1, 1.2), (W / 2 + T / 2 - 0.1, D - 1.2)),
                       ((-W / 2 + 1.2, D + T / 2 - 0.1), (W / 2 - 1.2, D + T / 2 - 0.1)), ((-W / 2 + 1.2, -T / 2 + 0.1), (-2.8, -T / 2 + 0.1)),
                       ((2.8, -T / 2 + 0.1), (W / 2 - 1.2, -T / 2 + 0.1))):
            merlons_line(bm, p0, p1, H, 0.42, 0.5, 0.22, 0.38)
        segs = max(S["segs"] * 2, 16)
        for sx in (-1, 1):  # corner towers
            for y, roof in ((0, False), (D, True)):
                cyl(bm, 1.25, 4.6, M((sx * W / 2, y, 0)), segs=segs)
                if not roof:
                    cyl(bm, 1.4, 0.25, M((sx * W / 2, y, 4.6)), segs=segs)
                    merlons_ring(bm, (sx * W / 2, y), 1.3, 4.85, 10)
            cyl(bm, 1.0, 5.0, M((sx * 1.85, -0.25, 0)), segs=segs)  # gatehouse towers
            cyl(bm, 1.12, 0.22, M((sx * 1.85, -0.25, 5.0)), segs=segs)
            merlons_ring(bm, (sx * 1.85, -0.25), 1.05, 5.22, 8, 0.36)
        box(bm, (2.8, 1.6, 1.8), M((0, 0, 2.6)))  # above the gate
        merlons_line(bm, (-0.9, -0.75), (0.9, -0.75), 4.4, 0.38, 0.45, 0.22, 0.3)
        for sx in (-1, 1):
            box(bm, (0.9, 1.4, 2.6), M((sx * 1.15, 0, 0)))  # gate jambs

        # keep
        kx, ky, kw, kh = 0.9, 6.0, 3.4, 7.2
        box(bm, (kw, kw, kh), M((kx, ky, 0)))
        box(bm, (kw + 0.3, kw + 0.3, 0.25), M((kx, ky, kh)))
        for p0, p1 in (((kx - kw / 2, ky - kw / 2 - 0.05), (kx + kw / 2, ky - kw / 2 - 0.05)), ((kx - kw / 2 - 0.05, ky - kw / 2), (kx - kw / 2 - 0.05, ky + kw / 2)),
                       ((kx + kw / 2 + 0.05, ky - kw / 2), (kx + kw / 2 + 0.05, ky + kw / 2)), ((kx - kw / 2, ky + kw / 2 + 0.05), (kx + kw / 2, ky + kw / 2 + 0.05))):
            merlons_line(bm, p0, p1, kh + 0.25, 0.4, 0.5, 0.25, 0.35)
        for sx in (-1, 1):
            for sy in (-1, 1):
                cyl(bm, 0.45, 1.4, M((kx + sx * kw / 2, ky + sy * kw / 2, kh - 0.6)), segs=max(S["segs"], 10))
        return kx, ky, kw, kh

    keep = {}
    obj("castle", MATS["stonewall"], lambda bm: keep.setdefault("k", walls(bm)))
    kx, ky, kw, kh = keep["k"]

    obj("roofs", MATS["slate"], lambda bm: [*[cyl(bm, 1.45, 2.4, M((sx * W / 2, D, 4.6)), r2=0.0, segs=max(S["segs"] * 2, 16)) for sx in (-1, 1)],
                                           *[cyl(bm, 0.55, 1.0, M((kx + sx * kw / 2, ky + sy * kw / 2, kh + 0.8)), r2=0.0, segs=max(S["segs"], 10))
                                             for sx in (-1, 1) for sy in (-1, 1)]])

    def openings(bm):
        box(bm, (1.4, 0.08, 0.3), M((0, -0.6, 2.3)))  # shadow above the doors
        for z in (2.2, 4.4):  # keep windows
            for dx in (-0.8, 0.8):
                box(bm, (0.22, 0.06, 0.7), M((kx + dx, ky - kw / 2 - 0.02, z)))
        for z in (2.4, 3.8):
            box(bm, (0.06, 0.2, 0.6), M((kx - kw / 2 - 0.02, ky, z)))
        for sx in (-1, 1):  # arrow slits on the front towers
            for a in (-math.pi / 2 - 0.5, -math.pi / 2 + 0.5):
                box(bm, (0.12, 0.08, 0.6), M((sx * 1.85 + math.cos(a) * 1.0, -0.25 + math.sin(a) * 1.0, 3.0), (0, 0, a + math.pi / 2)))
                box(bm, (0.12, 0.08, 0.6), M((sx * W / 2 + math.cos(a) * 1.25, math.sin(a) * 1.25, 2.6), (0, 0, a + math.pi / 2)))

    obj("openings", MATS["dark"], openings, bevel=False)
    obj("doors", MATS["planks"], lambda bm: box(bm, (1.4, 0.1, 2.3), M((0, -0.55, 0))))
    obj("portcullis", MATS["iron"], lambda bm: [*[box(bm, (0.07, 0.07, 2.6), M((x, -0.68, 0))) for x in (-0.6, -0.3, 0.0, 0.3, 0.6)],
                                               *[box(bm, (1.4, 0.07, 0.07), M((0, -0.68, z))) for z in (0.5, 1.2, 1.9, 2.5)]], bevel=False)

    def hall(bm_w, bm_r):
        x, y, w, d, h = -2.6, 5.2, 2.6, 4.2, 2.2
        box(bm_w, (w, d, h), M((x, y, 0)))
        prism(bm_r, w + 0.5, d + 0.3, 1.6, M((x, y, h)))
        cyl(bm_w, 0.25, 1.4, M((x, y + 1.2, h + 0.6)), segs=8)

    hw, hr = bmesh.new(), bmesh.new()
    hall(hw, hr)
    obj("hall", MATS["plaster"], lambda b: b.from_mesh(_tmp_mesh(hw)))
    obj("hall_roof", MATS["rooftile"], lambda b: b.from_mesh(_tmp_mesh(hr)))
    # half-timbering and door on the gable facing the gate
    obj("hall_beams", MATS["planks"], lambda bm: [*[box(bm, (0.12, 0.06, 2.2), M((x, 3.07, 0))) for x in (-3.8, -3.1, -2.1, -1.4)],
                                                 box(bm, (2.6, 0.06, 0.12), M((-2.6, 3.07, 1.4))), box(bm, (0.7, 0.08, 1.25), M((-2.6, 3.07, 0)))])
    obj("barrels", MATS["planks"], lambda bm: [cyl(bm, 0.3, 0.8, M((x, y, 0)), r2=0.3) for x, y in ((2.6, 1.6), (3.2, 1.9), (2.9, 2.5))])
    obj("barrel_hoops", MATS["iron"], lambda bm: [cyl(bm, 0.315, 0.06, M((x, y, z))) for x, y in ((2.6, 1.6), (3.2, 1.9), (2.9, 2.5)) for z in (0.15, 0.62)])
    obj("flagpole", MATS["planks"], lambda bm: cyl(bm, 0.06, 2.6, M((kx, ky, kh + 0.25)), segs=6))
    obj("flag", MATS["team"], lambda bm: flag(bm, 1.6, 0.95, M((kx, ky, kh + 2.75)), 1.5, 0.14, 12), bevel=False)
    obj("banners", MATS["team"], lambda bm: [box(bm, (0.7, 0.04, 1.4), M((sx * 1.85 + 0.0, -1.27, 2.9))) for sx in (-1, 1)], bevel=False)
    obj("banner_trim", MATS["gold"], lambda bm: [box(bm, (0.12, 0.05, 0.9), M((sx * 1.85, -1.29, 3.2))) for sx in (-1, 1)], bevel=False)
    for sx in (-1, 1):
        torch(sx * 0.95, -0.85, 2.2)


# ---------------------------------------------------------------- export

def main():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    ART.mkdir(parents=True, exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0  # no bastion.blend1 backups
    bpy.ops.wm.save_as_mainfile(filepath=str(ART / "bastion.blend"))  # so "//textures/..." resolves
    bake_textures()
    MATS.update(mats())
    global COLL
    sc = bpy.context.scene
    for era, build in zip(ERAS, (stone_age, bronze_age, medieval)):
        COLL = bpy.data.collections.new(era)
        sc.collection.children.link(COLL)
        build()
    MODELS.mkdir(parents=True, exist_ok=True)
    sizes = {}
    for era in ERAS:
        bpy.ops.object.select_all(action="DESELECT")
        for ob in bpy.data.collections[era].objects:
            ob.select_set(True)
        path = MODELS / f"bastion-{era}.glb"
        bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True, export_apply=True,
                                  export_image_format="JPEG", export_jpeg_quality=85, export_lights=False, export_cameras=False)
        sizes[era] = path.stat().st_size
    bpy.ops.wm.save_as_mainfile(filepath=str(ART / "bastion.blend"), compress=True)
    print(json.dumps({"style": STYLE, "objects": len(bpy.data.objects), "glb_bytes": sizes}))


main()
