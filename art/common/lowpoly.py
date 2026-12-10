"""Last Bastion: shared low-poly sprite rig (camera, light, palette, outline, shadow, contact sheet).

Every sprite asset script (art/<category>/<id>.py) imports this, builds its model with the helpers
below and calls render(). Same camera, light and outline for all, so the assets match each other and
the low-poly bastion (art/bastion/bastion.py, src/ui/bastion3d.ts).

Run an asset (Blender 5.2, from the repo root):
  blender -b --factory-startup --python-exit-code 1 --python art/<category>/<id>.py

Conventions (DESIGN.md 7.1-7.5):
- 1 Blender unit (BU) = 16 game px = 32 sprite px (sprites are drawn at 2x). Hit the pixel targets,
  not real-world proportions: units are chunky.
- The anchor (slot centre of a tower, foot point of a unit, centre of an icon) is the world origin.
  Ground is z = 0. Units face +X (screen right); the game mirrors them when they walk left.
- Camera: orthographic 3/4 view from the front (-Y), 45 deg down. Light from the top left, shadows
  fall to the bottom right (25 % black). Flat-shaded faces, one flat colour per material.
- Output: art/sprites/<era>/<category>/<id>_<state>_<frame>.png plus <id>.pivot.json (gitignored),
  packed into public/sprites/<era>.webp/.json by art/common/pack_atlas.py.
"""
import json
import math
import sys
import tempfile
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

ROOT = Path(__file__).resolve().parents[2]
SPRITES = ROOT / "art" / "sprites"
PREVIEW = ROOT / "art" / "preview"

PX_PER_BU = 32          # sprite px per Blender unit (= 16 game px)
ELEVATION = 45          # camera angle above the ground, degrees
OUTLINE_PX = 4          # dark contour in sprite px (= 2 game px, DESIGN.md 7.3)
OUTLINE = (0x1A / 255, 0x14 / 255, 0x10 / 255)
SHADOW_ALPHA = 0.25     # DESIGN.md 7.1
SAMPLES = 24

# Canvas (sprite px) and anchor pixel (x from left, y from top) per category. Units: see unit_canvas().
CANVAS = {
    "tower": ((176, 192), (88, 116)),      # model fits 64x64 game px, may rise 16 px above the slot; room for the shadow
    "building": ((320, 220), (160, 128)),  # card picture, about 140x90 game px
    "ability": ((112, 112), (56, 56)),     # round button icon, about 50 game px
    "icon": ((96, 96), (48, 48)),          # HUD/menu symbol, 20-34 game px, centred; render with elevation=ICON_ELEVATION
    "slot": ((176, 160), (84, 72)),        # building spot plinth, at most 64 game px wide, anchor = slot centre
    "deco": ((128, 128), (64, 88)),        # map decoration (tuft, stone, bush), anchor = foot point
}
ICON_ELEVATION = 20     # icons look at the camera more than units do (coin face, heart, star)

# Map colours per era, same values as EraTheme in src/config/eras.ts (sRGB hex).
THEME = {
    "stone": {"grass": 0x4A6B3A, "grass_dark": 0x3D5A30, "path": 0xB08D57, "path_edge": 0x8A6C3F},
    "bronze": {"grass": 0x7D7A45, "grass_dark": 0x686536, "path": 0xC9A66B, "path_edge": 0x9C7C48},
    "medieval": {"grass": 0x41693A, "grass_dark": 0x34582E, "path": 0x8F8A80, "path_edge": 0x66625A},
    "gunpowder": {"grass": 0x56713F, "grass_dark": 0x475F34, "path": 0x9A8A6A, "path_edge": 0x6F6248},
    "industrial": {"grass": 0x5D6650, "grass_dark": 0x4C5442, "path": 0x6F6862, "path_edge": 0x4A4541},
}
MAP_ERAS = list(THEME)

# Map tiles (top-down, game px): ground repeats every GROUND_TILE in both axes; the lane band is LANE_BAND wide
# (LANE_SURFACE walkable + LANE_EDGE darker edge on each side + the rest a soft border) and the straight tiles
# repeat every LANE_TILE along the lane. See art/map/README in DESIGN.md 7.5.
GROUND_TILE = 256
LANE_BAND = 72
LANE_SURFACE = 48
LANE_EDGE = 6
LANE_TILE = 64


def unit_canvas(radius):
    """Canvas for an enemy or soldier of game radius r: room for long bodies, foot point low in the frame."""
    side = int(math.ceil(radius * 12 / 4)) * 4  # sprite px, about 6 radii; generous: the packer trims empty space
    return (side, side), (side // 2, int(side * 0.7))


# ----------------------------------------------------------------- palette

def hexcol(h, a=1.0):
    """sRGB hex -> linear RGBA (Blender colour sockets are linear)."""
    return ((h >> 16 & 255) / 255) ** 2.2, ((h >> 8 & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2, a


TEAM = 0x64B5F6  # own side only (flags, shields, pennants); enemies never wear blue
PAL = {
    # shared
    "team": TEAM, "team_dark": 0x2E6FB0, "dark": 0x1E1610, "skin": 0xC68B59, "skin_dark": 0x9A6440,
    "fire": 0xFF7A1A, "flame": 0xFFD060, "rope": 0xD7C9A8, "white": 0xF0EBE0,
    # stone age: wood, fur, stone
    "wood": 0x8A6239, "wood_dark": 0x5D3A1A, "bark": 0x6B4A2B, "hide": 0x9A7651, "fur": 0x7A5A3A,
    "fur_grey": 0x8E8A84, "bone": 0xE6DCC2, "rock": 0x77736B, "rock_light": 0x9C978C, "thatch": 0xB08A4A,
    # bronze age: clay, bronze, linen
    "clay": 0xB89462, "plaster": 0xCDB58A, "bronze": 0xC08040, "bronze_dark": 0x8A5A2A, "linen": 0xE8DCC0,
    "terracotta": 0xB0603A,
    # middle ages: stone, iron, heraldry
    "stone": 0x8F8A80, "stone_dark": 0x6A665E, "iron": 0x4A4C52, "steel": 0xA8AEB6, "slate": 0x4A5563,
    "rooftile": 0x9A4A2E, "red": 0xA8231C, "gold": 0xE0B040, "leather": 0x6E4A2A,
    # gunpowder: dark wood, brass, powder smoke
    "oak": 0x5A3E26, "brass": 0xC9A23A, "powder": 0x2E2B28, "smoke": 0xBFB8AE, "canvas": 0xD8CCAA,
    # industrial: steel, brick, steam
    "brick": 0x8E4A34, "concrete": 0x9A968E, "soot": 0x3A3836, "rust": 0x8A4E2C, "coal": 0x2A2826,
    # signal colours (DESIGN.md 3.2), identical in every era
    "coin": 0xF0C674, "coin_edge": 0xB8862B, "hp": 0xE57373, "success": 0x81C784,
}

_MATS = {}


def mat(name, color=None, emit=0.0, metal=0.0, rough=0.8):
    """Flat material. `color` is a hex int or a PAL key (default: PAL[name]). emit > 0 for fire and glow."""
    key = (name, color, emit, metal, rough)
    if key in _MATS:
        return _MATS[key]
    c = PAL[name] if color is None else (PAL[color] if isinstance(color, str) else color)
    m = bpy.data.materials.new(name)
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = hexcol(c)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if emit:
        p.inputs["Emission Color"].default_value = hexcol(c)
        p.inputs["Emission Strength"].default_value = emit
    _MATS[key] = m
    return m


# ---------------------------------------------------------------- geometry (bmesh, flat faces)

def M(loc=(0, 0, 0), rot=(0, 0, 0), scale=None):
    """Matrix from location, Euler rotation (radians) and optional scale."""
    m = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4()
    return m @ Matrix.Diagonal((*scale, 1)) if scale else m


def cyl(bm, r, h, m=Matrix(), r2=None, segs=6):
    """Cylinder/cone, base at the local origin, axis +Z. r2=0 gives a cone."""
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r,
                          radius2=r if r2 is None else r2, depth=h, matrix=m @ Matrix.Translation((0, 0, h / 2)))


def box(bm, size, m=Matrix()):
    """Box (x, y, z size), base centred on the local origin."""
    bmesh.ops.create_cube(bm, size=1.0, matrix=m @ Matrix.Translation((0, 0, size[2] / 2)) @ Matrix.Diagonal((*size, 1)))


def ball(bm, r, m=Matrix(), segs=6):
    """Low-poly sphere centred on the local origin (scale m for ellipsoids)."""
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r, matrix=m) if segs <= 6 else \
        bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=max(4, segs // 2), radius=r, matrix=m)


def prism(bm, w, d, h, m=Matrix()):
    """Gable roof / wedge: triangle w wide and h high, extruded d along Y, base centred at the origin."""
    pts = [(-w / 2, 0), (w / 2, 0), (0, h)]
    vs = [bm.verts.new(m @ Vector((x, y, z))) for y in (-d / 2, d / 2) for x, z in pts]
    bm.faces.new(vs[:3][::-1])
    bm.faces.new(vs[3:])
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((vs[i], vs[j], vs[3 + j], vs[3 + i]))


def screen_axes(elevation=ELEVATION):
    """Screen right, screen up and toward-the-camera as world vectors, for models built facing the camera
    (icons). Use the elevation you render with: (0, cos, sin) as "up" is only right at 45 degrees."""
    el = math.radians(elevation)
    return Vector((1, 0, 0)), Vector((0, math.sin(el), math.cos(el))), Vector((0, -math.cos(el), math.sin(el)))


def part(name, material, build, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """One object from a bmesh build function. Pivot at `loc` (pose it later via .location/.rotation_euler);
    build() works in the part's local space. Returns the object."""
    bm = bmesh.new()
    build(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.location, ob.rotation_euler = loc, rot
    if parent:
        ob.parent = parent
    return ob


def empty(name, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Pivot for a group of parts (a leg, an arm, a wheel)."""
    ob = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location, ob.rotation_euler = loc, rot
    if parent:
        ob.parent = parent
    return ob


def clear():
    """Remove all objects and materials of the previous model (keeps camera, lights, ground)."""
    keep = {"cam", "sun", "fill", "ground"}
    for ob in list(bpy.data.objects):
        if ob.name not in keep:
            bpy.data.objects.remove(ob)
    for me in list(bpy.data.meshes):
        if me.users == 0:
            bpy.data.meshes.remove(me)
    _MATS.clear()


# ---------------------------------------------------------------- scene

def setup():
    """Empty scene with camera, sun, fill, ambient and an invisible shadow-catcher ground."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"  # tiny frames: CPU is fast enough and keeps the GPU free
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 2
    sc.render.threads_mode = "FIXED"
    sc.render.threads = 4
    sc.render.film_transparent = True
    sc.render.filter_size = 1.0
    sc.render.resolution_percentage = 100
    sc.render.image_settings.media_type = "IMAGE"
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"  # palette colours stay what they are (AgX washes them out)
    sc.view_settings.look = "None"

    world = bpy.data.worlds.new("world")
    sc.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = hexcol(0xE6EEFF)
    bg.inputs["Strength"].default_value = 0.55

    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    el = math.radians(ELEVATION)
    cam.location = (0, -40 * math.cos(el), 40 * math.sin(el))
    cam.rotation_euler = (math.pi / 2 - el, 0, 0)
    cam.data.clip_start, cam.data.clip_end = 1, 100

    # Light from the top left of the screen and a bit behind: short shadows fall to the bottom right
    # (steeper than the bastion sun so shadows stay inside the sprite canvas).
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sc.collection.objects.link(sun)
    sun.data.energy = 3.2
    sun.data.color = (1.0, 0.94, 0.85)
    sun.data.angle = math.radians(4)
    sun.rotation_euler = (Vector((-6, 4, 16)) * -1).to_track_quat("-Z", "Y").to_euler()
    fill = bpy.data.objects.new("fill", bpy.data.lights.new("fill", "SUN"))
    sc.collection.objects.link(fill)
    fill.data.energy = 0.6
    fill.data.color = (0.75, 0.83, 1.0)
    fill.rotation_euler = (Vector((6, -8, 4)) * -1).to_track_quat("-Z", "Y").to_euler()
    fill.data.use_shadow = False

    me = bpy.data.meshes.new("ground")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=40)
    bm.to_mesh(me)
    bm.free()
    ground = bpy.data.objects.new("ground", me)
    sc.collection.objects.link(ground)
    ground.is_shadow_catcher = True
    return sc


def _frame_camera(canvas, anchor, elevation=ELEVATION):
    sc = bpy.context.scene
    el = math.radians(elevation)
    sc.camera.location = (0, -40 * math.cos(el), 40 * math.sin(el))
    sc.camera.rotation_euler = (math.pi / 2 - el, 0, 0)
    w, h = canvas
    sc.render.resolution_x, sc.render.resolution_y = w, h
    cam = sc.camera.data
    big = max(w, h)
    cam.sensor_fit = "AUTO"
    cam.ortho_scale = big / PX_PER_BU
    # The origin projects to the image centre; shift moves it onto the anchor pixel
    # (shift moves the camera frame: shift_x > 0 moves the content left, shift_y > 0 moves it down).
    cam.shift_x = (w / 2 - anchor[0]) / big
    cam.shift_y = (anchor[1] - h / 2) / big


def _render_rgba(path):
    sc = bpy.context.scene
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(str(path))
    a = np.empty(img.size[0] * img.size[1] * 4, dtype=np.float32)
    img.pixels.foreach_get(a)
    out = a.reshape(img.size[1], img.size[0], 4)[::-1].copy()  # top row first
    bpy.data.images.remove(img)
    return out


def _dilate(alpha, r):
    out = alpha.copy()
    h, w = alpha.shape
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx * dx + dy * dy > r * r + r:
                continue
            sh = np.zeros_like(alpha)
            sh[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = alpha[max(0, -dy):h + min(0, -dy), max(0, -dx):w + min(0, -dx)]
            np.maximum(out, sh, out=out)
    return out


def _blur(a, r=1):
    p = np.pad(a, r)
    h, w = a.shape
    k = 2 * r + 1
    return sum(p[dy:dy + h, dx:dx + w] for dy in range(k) for dx in range(k)) / (k * k)


def _over(top, bottom):
    """Straight-alpha 'over'."""
    ta, ba = top[..., 3:4], bottom[..., 3:4]
    oa = ta + ba * (1 - ta)
    rgb = np.where(oa > 1e-6, (top[..., :3] * ta + bottom[..., :3] * ba * (1 - ta)) / np.maximum(oa, 1e-6), 0)
    return np.concatenate([rgb, oa], axis=-1)


def _model_objects():
    return [o for o in bpy.context.scene.objects if o.type in {"MESH", "CURVE"} and o.name != "ground"]


def _frame(tmp, shadow, outline):
    sc = bpy.context.scene
    ground = bpy.data.objects["ground"]
    ground.hide_render = True
    obj = _render_rgba(tmp / "obj.png")
    out = obj
    if outline:
        ring = _dilate(obj[..., 3], outline)
        line = np.zeros_like(obj)
        line[..., :3] = OUTLINE
        line[..., 3] = ring
        out = _over(obj, line)
    if shadow:
        ground.hide_render = False
        models = _model_objects()
        for o in models:
            o.visible_camera = False
        sh = _render_rgba(tmp / "shadow.png")
        for o in models:
            o.visible_camera = True
        s = np.zeros_like(obj)
        s[..., 3] = np.clip((_blur(sh[..., 3]) - 0.05) / 0.6, 0, 1) * SHADOW_ALPHA  # cut catcher noise
        out = _over(out, s)
        ground.hide_render = True
    return out


def save_png(arr, path):
    h, w = arr.shape[:2]
    img = bpy.data.images.new(Path(path).stem, w, h, alpha=True)
    img.pixels.foreach_set(np.ascontiguousarray(arr[::-1]).astype(np.float32).ravel())
    img.filepath_raw = str(path)
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def render(era, category, asset_id, states, pose, canvas=None, anchor=None, radius=None, shadow=True, outline=OUTLINE_PX,
           elevation=ELEVATION, kind=None):
    """Render all frames of one asset in one era.

    states: {"walk": 6, "idle": 1}; pose(state, i, n) moves/rotates parts for frame i of n.
    canvas/anchor: sprite px, default per CANVAS[kind or category] or unit_canvas(radius) for enemy/soldier.
    elevation: camera angle, 45 for everything standing on the map, ICON_ELEVATION for UI symbols.
    Returns the frames as {state: [rgba arrays]} for contact_sheet().
    """
    if canvas is None:
        canvas, anchor = unit_canvas(radius) if radius else CANVAS[kind or category]
    _frame_camera(canvas, anchor, elevation)
    out_dir = SPRITES / era / category
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / f"{asset_id}.pivot.json").write_text(json.dumps({"x": anchor[0] / canvas[0], "y": anchor[1] / canvas[1]}))
    frames = {}
    with tempfile.TemporaryDirectory() as td:
        for state, n in states.items():
            frames[state] = []
            for i in range(n):
                pose(state, i, n)
                bpy.context.view_layer.update()
                rgba = _frame(Path(td), shadow, outline)
                save_png(rgba, out_dir / f"{asset_id}_{state}_{i}.png")
                frames[state].append(rgba)
    _report(era, category, asset_id, frames, canvas, anchor)
    return frames


def _report(era, category, asset_id, frames, canvas, anchor):
    """One JSON line: figure size in game px (without the shadow) and whether anything touches the canvas edge."""
    a = np.maximum.reduce([f[..., 3] for fs in frames.values() for f in fs])
    ys, xs = np.nonzero(a > SHADOW_ALPHA + 0.1)  # the shadow is at most SHADOW_ALPHA opaque
    edge = bool(a[0].max() > 0.05 or a[-1].max() > 0.05 or a[:, 0].max() > 0.05 or a[:, -1].max() > 0.05)
    print(json.dumps({"asset": f"{era}/{category}/{asset_id}", "frames": {k: len(v) for k, v in frames.items()},
                      "game_px": {"w": int((xs.max() - xs.min() + 1) / 2), "h": int((ys.max() - ys.min() + 1) / 2),
                                  "above_anchor": int((anchor[1] - ys.min()) / 2), "below_anchor": int((ys.max() - anchor[1]) / 2),
                                  "left": int((anchor[0] - xs.min()) / 2), "right": int((xs.max() - anchor[0]) / 2)},
                      "clipped": edge}))


# ---------------------------------------------------------------- top-down map tiles

def periodic(build, period_x=None, period_y=None):
    """Call build(dx, dy) for the tile and its neighbours, so geometry and shadows that cross a tile edge
    come back in on the opposite edge and the rendered tile repeats without seams. Periods in BU
    (game px / 16); None = not repeating along that axis."""
    for dx in ((-period_x, 0, period_x) if period_x else (0,)):
        for dy in ((-period_y, 0, period_y) if period_y else (0,)):
            build(dx, dy)


def render_tile(era, asset_id, size, shadow=False, samples=None):
    """Top-down render of one map tile centred on the world origin, exactly `size` (w, h) game px.

    Screen right = +X, screen up = +Y, same sun as the units (shadows fall right and down). No outline.
    The frame is stored as map/<asset_id>_idle_0 with "tile": true in the pivot file, so the packer keeps
    it untrimmed. shadow=True composites shadows cast onto the invisible catcher (for tiles with transparent
    parts, like the lane border); an opaque ground does not need it. Returns the RGBA frame.
    """
    sc = bpy.context.scene
    if samples:
        sc.cycles.samples = samples
    canvas = (int(size[0] * 2), int(size[1] * 2))
    anchor = (canvas[0] // 2, canvas[1] // 2)
    _frame_camera(canvas, anchor, 90)
    out_dir = SPRITES / era / "map"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / f"{asset_id}.pivot.json").write_text(json.dumps({"x": 0.5, "y": 0.5, "tile": True}))
    bpy.context.view_layer.update()
    with tempfile.TemporaryDirectory() as td:
        rgba = _frame(Path(td), shadow, 0)
    save_png(rgba, out_dir / f"{asset_id}_idle_0.png")
    solid = rgba[rgba[..., 3] > 0.99][:, :3]
    mean = "#%02x%02x%02x" % tuple(int(c * 255) for c in solid.mean(axis=0)) if len(solid) else None
    print(json.dumps({"tile": f"{era}/map/{asset_id}", "game_px": list(size),
                      "opaque": float((rgba[..., 3] > 0.99).mean().round(3)), "mean_srgb": mean}))
    return rgba


def tile_sheet(tiles, path, repeat=(3, 2), era=None):
    """Seam check: each tile repeated `repeat` times without gaps, at sprite size (2x) and at game size (1x),
    on the era grass. tiles: [rgba frames]."""
    bg = _srgb(GRASS.get(era, 0x4A6B3A))
    rows = []
    for t in tiles:
        for img in (t, _half(t)):
            big = np.tile(img, (repeat[1], repeat[0], 1))
            rows.append(_over(big, np.broadcast_to(bg, big.shape).copy()))
    width = max(r.shape[1] for r in rows) + 16
    pad = lambda r: np.concatenate([r, np.tile(_srgb(0x14110F), (r.shape[0], width - r.shape[1], 1))], axis=1)
    gap = np.tile(_srgb(0x14110F), (16, width, 1))
    sheet = np.concatenate([x for r in rows for x in (pad(r), gap)])
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    save_png(sheet, path)
    print(json.dumps({"tile_sheet": str(path)}))


# ---------------------------------------------------------------- contact sheet

GRASS = {era: t["grass"] for era, t in THEME.items()}
PATH = {era: t["path"] for era, t in THEME.items()}


def _srgb(h):
    return np.array([(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, 1.0], dtype=np.float32)


def _half(a):
    h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2
    a = a[:h, :w]
    pa = a[..., :3] * a[..., 3:4]
    s = lambda x: (x[0::2, 0::2] + x[1::2, 0::2] + x[0::2, 1::2] + x[1::2, 1::2]) / 4
    al = s(a[..., 3:4])
    return np.concatenate([s(pa) / np.maximum(al, 1e-6), al], axis=-1)


def contact_sheet(sheets, path, era_bg=None):
    """Review image: per era and state one row of frames at sprite size (2x) on grass, then the same frames
    at real in-game size (1x) on grass and on the path colour. Red dot = anchor. sheets: [(era, frames, anchor)]."""
    rows = []
    for era, frames, anchor in sheets:
        bgc, pathc = _srgb(GRASS.get(era_bg or era, 0x4A6B3A)), _srgb(PATH.get(era_bg or era, 0xB08D57))
        for state, fs in frames.items():
            h, w = fs[0].shape[:2]
            big = np.tile(bgc, (h + 8, (w + 8) * len(fs), 1))
            for i, f in enumerate(fs):
                tile = _over(f, np.broadcast_to(bgc, f.shape).copy())
                tile[anchor[1] - 1:anchor[1] + 2, anchor[0] - 1:anchor[0] + 2] = (1, 0, 0, 1)
                big[4:4 + h, i * (w + 8) + 4:i * (w + 8) + 4 + w] = tile
            small = [_half(f) for f in fs]
            sh, sw = small[0].shape[:2]
            row2 = np.tile(bgc, (sh + 8, (sw + 8) * len(fs) * 2, 1))
            for i, f in enumerate(small):
                row2[4:4 + sh, i * (sw + 8) + 4:i * (sw + 8) + 4 + sw] = _over(f, np.broadcast_to(bgc, f.shape).copy())
                x = (len(fs) + i) * (sw + 8) + 4
                row2[:, x - 4:x + sw + 4] = pathc
                row2[4:4 + sh, x:x + sw] = _over(f, np.broadcast_to(pathc, f.shape).copy())
            rows += [big, row2]
    width = max(r.shape[1] for r in rows)
    sheet = np.concatenate([np.concatenate([r, np.tile(_srgb(0x14110F), (r.shape[0], width - r.shape[1], 1))], axis=1) for r in rows])
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    save_png(sheet, path)
    print(json.dumps({"contact_sheet": str(path)}))


def args():
    """key=value arguments after `--`."""
    return dict(a.split("=", 1) for a in sys.argv[sys.argv.index("--") + 1:]) if "--" in sys.argv else {}
