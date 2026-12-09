"""Last Bastion: map lane tiles (laneH, laneV, cornerNE/NW/SE/SW) for every map era, top-down.

One model function per era lays the lane along a set of arms: a straight is the arms (+u, -u), a corner the
two arms of its open sides. Lane band across (game px): border 6 | edge 6 | surface 48 | edge 6 | border 6
(lp.LANE_BAND). Corners: outer side rounded around the waypoint, inner side with a small fillet; the open
sides are straight before the tile edge, so the cross-profile matches the strips.
  stone: trampled earth, pebbles · bronze: packed clay, edge stones · medieval: cobbles, kerb ·
  gunpowder: gravel, wheel ruts · industrial: grey setts, kerb with a steel strip.
Run: blender -b --factory-startup --python-exit-code 1 --python art/map/lane.py [-- era=medieval]
"""
import math
import random
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "common"))
import lowpoly as lp
from lowpoly import M, cyl, mat, part
from mathutils import Matrix

import bpy
import numpy as np

lp.setup()

S = lp.LANE_SURFACE / 32        # surface half width, BU (1.5)
W = S + lp.LANE_EDGE / 16       # edge outer half width (1.875)
B = lp.LANE_BAND / 32           # band half width (2.25)
P = lp.LANE_TILE / 16           # period of the straights (4)
E = B + 0.6                     # arms reach past the tile edge (geometry and shadows come in)
C = W + 0.25                    # inner fillet centre (on the diagonal), fillet of the edge line = 0.25
SQ2 = math.sqrt(2)              # side of a square 4-gon of radius 1
TILES = {"laneH": (((1, 0), (-1, 0)), (64, 72)), "laneV": (((0, 1), (0, -1)), (72, 64)),
         "cornerNE": (((0, 1), (1, 0)), (72, 72)), "cornerNW": (((0, 1), (-1, 0)), (72, 72)),
         "cornerSE": (((0, -1), (1, 0)), (72, 72)), "cornerSW": (((0, -1), (-1, 0)), (72, 72))}


# ---------------------------------------------------------------- colour: flat top face renders `hex`

def _gain():
    """Rendered linear value per unit albedo of a flat top face under the rig's lights."""
    part("calib", mat("calib", 0xBABABA), lambda bm: lp.box(bm, (8, 8, 0.01)))
    lp._frame_camera((32, 32), (16, 16), 90)
    with tempfile.TemporaryDirectory() as td:
        px = lp._frame(Path(td), False, 0)[16, 16, :3]
    lp.clear()
    return (px.astype(float) ** 2.2) / ((0xBA / 255) ** 2.2)


GAIN = _gain()


def tone(h, k=1.0):
    """Material colour (hex) whose flat top face renders as sRGB `h` scaled by k."""
    out = 0
    for i, g in enumerate(GAIN):
        c = ((h >> (16 - 8 * i) & 255) / 255 * k) ** 2.2 / g
        out = out << 8 | min(255, round(c ** (1 / 2.2) * 255))
    return out


def mix(a, b, t):
    ch = lambda h, s: h >> s & 255
    return sum(round(ch(a, s) * (1 - t) + ch(b, s) * t) << s for s in (16, 8, 0))


# ---------------------------------------------------------------- lane geometry

def side_lines(arms, m):
    """Polylines at lateral offset m from the centreline, one per side of the lane."""
    u1, u2 = arms
    if u1[0] == -u2[0] and u1[1] == -u2[1]:  # straight
        n = (-u1[1], u1[0])
        return [[(s * u1[0] + k * m * n[0], s * u1[1] + k * m * n[1]) for s in (-E - P, E + P)] for k in (1, -1)]
    pt = lambda a, b, c, d: (a * u1[0] + b * u2[0] + c, a * u1[1] + b * u2[1] + d)
    outer = [pt(E, -m, 0, 0)]
    for i in range(13):  # arc around the waypoint from -m*u2 to -m*u1
        a = i / 12 * math.pi / 2
        outer.append(pt(-m * math.sin(a), -m * math.cos(a), 0, 0))
    outer.append(pt(-m, E, 0, 0))
    k = max(C, m)
    r = k - m
    inner = [pt(E, m, 0, 0)]
    for i in range(9):  # fillet around k*(u1+u2) from s=k on arm 1 to s=k on arm 2
        a = i / 8 * math.pi / 2
        inner.append(pt(k - r * math.sin(a), k - r * math.cos(a), 0, 0))
    inner.append(pt(m, E, 0, 0))
    return [outer, inner]


def region(arms, m):
    """Closed polygon of the lane band out to offset m."""
    a, b = side_lines(arms, m)
    return a + b[::-1]


def inside(poly, p):
    x, y, c = p[0], p[1], False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
            c = not c
    return c


def depth(poly, p):
    """Distance inside the polygon (negative outside)."""
    d = 1e9
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        dx, dy = x2 - x1, y2 - y1
        t = max(0, min(1, ((p[0] - x1) * dx + (p[1] - y1) * dy) / (dx * dx + dy * dy or 1)))
        d = min(d, math.hypot(x1 + t * dx - p[0], y1 + t * dy - p[1]))
    return d if inside(poly, p) else -d


def straight(arms):
    return arms[0][0] == -arms[1][0] and arms[0][1] == -arms[1][1]


def along(line, length, seed, jit=0.25, periodic=False, axis=None):
    """Cut a polyline into pieces of about `length`: yields (centre, angle, piece length, rnd).
    periodic: joints repeat every P along the world axis (straights)."""
    pts = np.array(line, float)
    seg = np.linalg.norm(np.diff(pts, axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)])

    def at(l):
        i = min(np.searchsorted(cum, l, side="right") - 1, len(seg) - 1)
        t = (l - cum[i]) / seg[i]
        p = pts[i] + t * (pts[i + 1] - pts[i])
        d = pts[i + 1] - pts[i]
        return p, math.atan2(d[1], d[0])

    if periodic:
        n = max(1, round(P / length))
        js = [(k, (k % n) / n * P + random.Random(f"{seed}{k % n}").uniform(-jit, jit) * P / n) for k in range(n)]
        s0 = pts[0] @ np.array(axis)  # world coordinate of the line start along its axis
        joints = sorted(j + q * P for _, j in js for q in range(-3, 4))
        joints = [j - s0 if (pts[-1] - pts[0]) @ np.array(axis) > 0 else s0 - j for j in joints]
        joints = sorted(j for j in joints if -1 < j < cum[-1] + 1)
    else:
        n = max(1, round(cum[-1] / length))
        joints = [k / n * cum[-1] + (random.Random(f"{seed}{k}").uniform(-jit, jit) * cum[-1] / n if 0 < k < n else 0)
                  for k in range(n + 1)]
    for a, b in zip(joints, joints[1:]):
        mid = (a + b) / 2
        if not 0 <= mid <= cum[-1]:
            continue
        p, ang = at(mid)
        key = round(float(p @ np.array(axis)) % P * 8) if periodic else round(mid * 8)
        if periodic and not -P / 2 <= float(p @ np.array(axis)) < P / 2:
            continue  # one period; the caller repeats it
        yield p, ang, b - a, random.Random(f"{seed}/{key}")


def grid(arms, cell, seed, stagger=0.0, cross=None):
    """Cell centres in the lane, per arm in world-axis cells (periodic for straights), mitred in corners.
    Yields (x, y, angle of the arm axis, rnd)."""
    cross = cross or cell
    arms_used = [arms[0]] if straight(arms) else arms
    for u in arms_used:
        ax = 0 if u[0] else 1           # world axis the arm runs along
        n = round(P / cell)
        for i in range(-2 * n, 2 * n + 1):
            for j in range(-int(B / cross) - 1, int(B / cross) + 2):
                s = (i + (stagger * (j % 2))) * cell + cell / 2
                t = j * cross
                q = (s, t) if ax == 0 else (t, s)
                if not straight(arms):
                    o = arms[1] if u == arms[0] else arms[0]
                    if q[0] * u[0] + q[1] * u[1] < q[0] * o[0] + q[1] * o[1] + cell * 0.45:
                        continue
                    if abs(s) > E:
                        continue
                elif not -P / 2 <= s < P / 2:
                    continue  # one period; Model.reps repeats it
                yield q[0], q[1], ax * math.pi / 2, random.Random(f"{seed}/{i % n}/{j}")


class Model:
    """Collects geometry per material, one object per material at the end."""

    def __init__(self, era, arms):
        self.era, self.arms, self.parts = era, arms, {}
        self.th = lp.THEME[era]
        self.reps = [(0, 0)]
        if straight(arms):
            self.reps = [(d * P, 0) if arms[0][0] else (0, d * P) for d in (-1, 0, 1)]

    def add(self, colour, fn, z=0.0):
        self.parts.setdefault(colour, []).append((fn, z))

    def flat(self, colour, poly, z):
        """Flat polygon at height z (ngon, may be concave)."""
        def fn(bm, poly=poly):
            bm.faces.new([bm.verts.new((x, y, 0)) for x, y in poly])
        self.add(colour, fn, z)

    def build(self):
        for i, (colour, fns) in enumerate(self.parts.items()):
            def b(bm, fns=fns):
                for fn, z in fns:
                    tmp = len(bm.verts)
                    fn(bm)
                    for v in list(bm.verts)[tmp:]:
                        v.co.z += z
            part(f"lane{i}", mat(f"lane{i}", colour), b)

    # -- shared pieces
    def base(self, edge, surface):
        self.flat(edge, region(self.arms, W), 0.010)
        self.flat(surface, region(self.arms, S), 0.020)

    def lines(self, m):
        return side_lines(self.arms, m)

    def per_side(self, m, length, seed, jit=0.25):
        """Pieces along both sides at offset m (periodic on straights)."""
        ax = (1, 0) if self.arms[0][0] else (0, 1)
        for k, line in enumerate(self.lines(m)):
            yield from along(line, length, f"{self.era}{seed}{k}", jit, straight(self.arms), ax)

    def stone(self, colour, x, y, r, h, rot=0.0, segs=6, taper=0.7, rect=None, z=0.0):
        """Low faceted stone (frustum). rect=(length, width): a dressed block along `rot`."""
        for dx, dy in self.reps:
            m = M((x + dx, y + dy, 0), (0, 0, rot))
            if rect:
                m = m @ Matrix.Diagonal((rect[0] / SQ2, rect[1] / SQ2, 1, 1)) @ Matrix.Rotation(math.pi / 4, 4, "Z")
            self.add(colour, lambda bm, m=m: cyl(bm, r, h, m, r2=r * taper, segs=segs), z)

    def clod(self, colour, x, y, r, rnd, z=0.006):
        """Flat irregular patch."""
        n = rnd.randint(5, 7)
        a0 = rnd.uniform(0, 6.3)
        poly = [(x + math.cos(a0 + k / n * 6.283) * r * rnd.uniform(0.7, 1.1),
                 y + math.sin(a0 + k / n * 6.283) * r * rnd.uniform(0.7, 1.1)) for k in range(n)]
        for dx, dy in self.reps:
            self.flat(colour, [(px + dx, py + dy) for px, py in poly], z)

    def tufts(self, density=0.65, m=(1.95, 2.12)):
        """Grass tufts along the outer border, blades lean outwards over the ground."""
        g, gd = tone(self.th["grass"], 1.08), tone(self.th["grass_dark"])
        for k, line in enumerate(self.lines(sum(m) / 2)):
            for p, ang, ln, rnd in along(line, 0.42, f"{self.era}tuft{k}", 0.35, straight(self.arms),
                                         (1, 0) if self.arms[0][0] else (0, 1)):
                if rnd.random() > density:
                    continue
                out = np.array((-math.sin(ang), math.cos(ang)))
                c = p + out * rnd.uniform(-0.08, 0.1)
                # blades lean away from the lane centre (outer side of a straight is either side)
                sgn = 1 if depth(region(self.arms, 0.01), tuple(c + out * 0.3)) < depth(region(self.arms, 0.01), tuple(c)) else -1
                for b in range(rnd.randint(3, 5)):
                    lean = rnd.uniform(0.8, 1.15)
                    dirv = out * sgn + np.array((math.cos(ang), math.sin(ang))) * rnd.uniform(-0.8, 0.8)
                    yaw = math.atan2(dirv[1], dirv[0])
                    h = rnd.uniform(0.26, 0.38)
                    bx, by = c + np.array((rnd.uniform(-0.07, 0.07), rnd.uniform(-0.07, 0.07)))
                    col = gd if b % 2 else g
                    r = rnd.uniform(0.06, 0.09)
                    for dx, dy in self.reps:
                        m = M((bx + dx, by + dy, 0), (0, lean, yaw))
                        self.add(col, lambda bm, m=m, h=h, r=r: cyl(bm, r, h, m, r2=0, segs=3))

    def pebbles(self, colour, m, n_per, size, seed, h=0.05):
        for k, line in enumerate(self.lines(m)):
            for p, ang, ln, rnd in along(line, P / n_per, f"{self.era}{seed}{k}", 0.4, straight(self.arms),
                                         (1, 0) if self.arms[0][0] else (0, 1)):
                if rnd.random() < 0.5:
                    off = rnd.uniform(-0.12, 0.12)
                    q = p + np.array((-math.sin(ang), math.cos(ang))) * off
                    self.stone(colour, q[0], q[1], size * rnd.uniform(0.7, 1.2), h, rnd.uniform(0, 3), segs=5, taper=0.55)


# ---------------------------------------------------------------- eras

def model_stone(md):
    th = md.th
    md.base(tone(th["path_edge"]), tone(th["path"]))
    # earthy, uneven edge: clods of the edge colour bulge into the border
    for p, ang, ln, rnd in md.per_side((S + W) / 2 + 0.25, 0.35, "clod", 0.4):
        md.clod(tone(th["path_edge"], rnd.uniform(0.96, 1.02)), p[0], p[1], rnd.uniform(0.16, 0.24), rnd, 0.008)
    # trampled patches and a few pebbles on the surface (low contrast)
    surf = region(md.arms, S)
    for x, y, a, rnd in grid(md.arms, 1.0, "stone", 0.5, 1.0):
        if rnd.random() < 0.45 and depth(surf, (x, y)) > 0.3:
            md.clod(tone(th["path"], 0.95), x + rnd.uniform(-.3, .3), y + rnd.uniform(-.3, .3), rnd.uniform(0.22, 0.34), rnd, 0.022)
    for x, y, a, rnd in grid(md.arms, 0.5, "peb", 0.5, 0.5):
        if rnd.random() < 0.3 and depth(surf, (x, y)) > 0.15:
            md.stone(tone(mix(lp.PAL["rock_light"], th["path"], 0.3), 1.1), x + rnd.uniform(-.15, .15), y + rnd.uniform(-.15, .15),
                     rnd.uniform(0.08, 0.13), 0.06, rnd.uniform(0, 3), segs=5, taper=0.5)
    md.pebbles(tone(lp.PAL["rock"]), (W + B) / 2, 5, 0.1, "bpeb")
    md.tufts(0.7)


def model_bronze(md):
    th = md.th
    md.base(tone(th["path_edge"], 0.8), tone(th["path"]))
    surf = region(md.arms, S)
    for x, y, a, rnd in grid(md.arms, 1.0, "clay", 0.5, 1.0):
        if rnd.random() < 0.4 and depth(surf, (x, y)) > 0.3:
            md.clod(tone(th["path"], rnd.choice((0.96, 1.03))), x + rnd.uniform(-.3, .3), y + rnd.uniform(-.3, .3),
                    rnd.uniform(0.25, 0.4), rnd, 0.022)
    # edge stones: rounded blocks set along the edge band
    for p, ang, ln, rnd in md.per_side((S + W) / 2, 0.5, "edge", 0.2):
        L = max(ln - 0.07, 0.15)
        md.stone(tone(mix(th["path_edge"], lp.PAL["plaster"], 0.45), rnd.uniform(0.95, 1.05)), p[0], p[1], 1, 0.08, ang,
                 segs=4, taper=0.72, rect=(L, 0.33))
    md.pebbles(tone(lp.PAL["clay"], 0.9), (W + B) / 2 + 0.05, 4, 0.09, "bpeb")
    md.tufts(0.75)


def model_medieval(md):
    th = md.th
    mortar = tone(mix(th["path"], th["path_edge"], 0.4))
    md.base(tone(th["path_edge"], 0.8), mortar)
    surf = region(md.arms, S)
    for x, y, a, rnd in grid(md.arms, 0.5, "cob", 0.5, 0.46):
        q = (x + rnd.uniform(-0.04, 0.04), y + rnd.uniform(-0.04, 0.04))
        if depth(surf, q) > 0.2:
            md.stone(tone(th["path"], rnd.uniform(0.98, 1.06)), q[0], q[1], rnd.uniform(0.25, 0.28), 0.04,
                     rnd.uniform(0, 1.05), segs=6, taper=0.82)
    # kerb: dressed stones along the edge, a little higher
    for p, ang, ln, rnd in md.per_side((S + W) / 2, 0.9, "kerb", 0.15):
        L = max(ln - 0.06, 0.1)
        md.stone(tone(th["path_edge"], rnd.uniform(0.98, 1.08)), p[0], p[1], 1, 0.1, ang,
                 segs=4, taper=0.85, rect=(L, 0.32))
    md.tufts(0.6)


def model_gunpowder(md):
    th = md.th
    md.base(tone(th["path_edge"]), tone(th["path"]))
    # wheel ruts: darker bands at +-0.75 that follow the turn
    rut = tone(mix(th["path"], th["path_edge"], 0.6))
    for k, (a, b) in enumerate(zip(md.lines(0.62), md.lines(0.9))):
        md.flat(rut, a + b[::-1], 0.024)
    surf = region(md.arms, S)
    for x, y, a, rnd in grid(md.arms, 0.25, "grav", 0.5, 0.25):
        q = (x + rnd.uniform(-.1, .1), y + rnd.uniform(-.1, .1))
        if rnd.random() < 0.28 and depth(surf, q) > 0.08:
            c = rnd.choice((tone(lp.PAL["smoke"], 0.82), tone(th["path_edge"], 1.05), tone(th["path"], 1.1)))
            md.stone(c, q[0], q[1], rnd.uniform(0.04, 0.065), 0.035, rnd.uniform(0, 3), segs=4, taper=0.5)
    # coarser gravel on the edge band
    for p, ang, ln, rnd in md.per_side((S + W) / 2, 0.22, "egrav", 0.35):
        q = p + np.array((-math.sin(ang), math.cos(ang))) * rnd.uniform(-0.08, 0.08)
        md.stone(tone(lp.PAL["rock"], rnd.uniform(0.95, 1.1)), q[0], q[1], rnd.uniform(0.07, 0.1), 0.05, rnd.uniform(0, 3), segs=5,
                 taper=0.5)
    for p, ang, ln, rnd in md.per_side(W + 0.12, 0.35, "clod", 0.4):
        md.clod(tone(th["path_edge"], 0.98), p[0], p[1], rnd.uniform(0.12, 0.2), rnd, 0.008)
    md.tufts(0.6)


def model_industrial(md):
    th = md.th
    joint = tone(mix(th["path"], th["path_edge"], 0.7))
    md.base(joint, joint)
    surf = region(md.arms, S)
    for x, y, a, rnd in grid(md.arms, 0.5, "sett", 0.5, 0.5):
        if depth(surf, (x, y)) > 0.21:
            md.stone(tone(th["path"], rnd.uniform(0.98, 1.06)), x, y, 1, 0.05, a, segs=4, taper=0.86, rect=(0.45, 0.42))
    # kerb: concrete-grey stones with a steel strip on the lane side
    for p, ang, ln, rnd in md.per_side((S + W) / 2 + 0.03, 1.0, "kerb", 0.05):
        L = max(ln - 0.05, 0.1)
        md.stone(tone(mix(th["path_edge"], lp.PAL["concrete"], 0.25), rnd.uniform(0.98, 1.05)), p[0], p[1], 1, 0.1,
                 ang, segs=4, taper=0.88, rect=(L, 0.3))
    for a, b in zip(md.lines(S), md.lines(S + 0.07)):
        md.flat(tone(lp.PAL["iron"], 1.1), a + b[::-1], 0.11)
    md.tufts(0.45)


MODELS = {"stone": model_stone, "bronze": model_bronze, "medieval": model_medieval, "gunpowder": model_gunpowder,
          "industrial": model_industrial}


def main():
    want = lp.args().get("era")
    for era in ([want] if want else lp.MAP_ERAS):
        out = {}
        for tid, (arms, size) in TILES.items():
            lp.clear()
            md = Model(era, arms)
            MODELS[era](md)
            md.build()
            out[tid] = lp.render_tile(era, tid, size, shadow=True)
        lp.tile_sheet([out["laneH"], out["laneV"]], lp.PREVIEW / "map" / f"lane_{era}.png", repeat=(3, 2), era=era)


main()
