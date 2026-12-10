import type { Path, Point } from '../core/path';

/**
 * Where the map sprites go (DESIGN.md 7.5): lane tiles along the route and
 * scattered decorations. Kept free of Phaser so it can be tested in node;
 * GameScene draws the pieces. Sizes match art/common/lowpoly.py.
 */

/** The ground tile repeats every GROUND_TILE game px from world (0, 0). */
export const GROUND_TILE = 256;
/** Lane band across: border, edge, 48 px surface, edge, border. */
export const LANE_BAND = 72;
/** Straight lane tiles repeat every LANE_TILE game px along the lane, from world 0. */
export const LANE_TILE = 64;

export type LanePieceId = 'laneH' | 'laneV' | 'cornerNE' | 'cornerNW' | 'cornerSE' | 'cornerSW';
export const LANE_PIECES: readonly LanePieceId[] = ['laneH', 'laneV', 'cornerNE', 'cornerNW', 'cornerSE', 'cornerSW'];

export interface LanePiece {
  id: LanePieceId;
  /** Top-left of the whole tile in game px. */
  x: number;
  y: number;
  /** The visible part of the tile, in game px inside the tile; absent = all of it. */
  crop?: { x: number; y: number; w: number; h: number };
}

/** Compass side of `to` as seen from `from` (N is up the screen). */
function side(from: Point, to: Point): 'N' | 'S' | 'E' | 'W' {
  if (from.y === to.y) return to.x > from.x ? 'E' : 'W';
  return to.y > from.y ? 'S' : 'N';
}

/**
 * Lane tiles for a route: straight strips from waypoint to waypoint, cut from
 * world-aligned tiles, then a corner tile on every turn (drawn last, it hides
 * the strip ends). Undefined if a segment is not axis-aligned: the game then
 * draws the code lane.
 */
export function lanePieces(points: readonly Point[]): LanePiece[] | undefined {
  const strips: LanePiece[] = [];
  const corners: LanePiece[] = [];
  const half = LANE_BAND / 2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    if (a.x !== b.x && a.y !== b.y) return undefined;
    const horizontal = a.y === b.y;
    const from = horizontal ? Math.min(a.x, b.x) : Math.min(a.y, b.y);
    const to = horizontal ? Math.max(a.x, b.x) : Math.max(a.y, b.y);
    for (let t = Math.floor(from / LANE_TILE) * LANE_TILE; t < to; t += LANE_TILE) {
      const start = Math.max(from, t) - t;
      const length = Math.min(to, t + LANE_TILE) - t - start;
      strips.push(
        horizontal
          ? { id: 'laneH', x: t, y: a.y - half, crop: { x: start, y: 0, w: length, h: LANE_BAND } }
          : { id: 'laneV', x: a.x - half, y: t, crop: { x: 0, y: start, w: LANE_BAND, h: length } },
      );
    }
    const next = points[i + 1];
    if (!next) continue;
    const sides = new Set([side(b, a), side(b, next)]);
    const ns = sides.has('N') ? 'N' : sides.has('S') ? 'S' : '';
    const ew = sides.has('E') ? 'E' : sides.has('W') ? 'W' : '';
    // A waypoint in a straight line needs no corner.
    if (ns && ew) corners.push({ id: `corner${ns}${ew}` as LanePieceId, x: b.x - half, y: b.y - half });
  }
  return [...strips, ...corners];
}

export interface Decoration {
  x: number;
  y: number;
  /** Large decorations (bushes, rocks, props) stand further from lane and slots. */
  large: boolean;
  /** 0–1, picks the variant. */
  pick: number;
}

/**
 * Deterministic decorations for a map, sorted top to bottom so lower ones
 * overlap upper ones. Sparse inside the play area, clear of the lane and the
 * building spots; `area` is the play area, `spread` how far beyond it to fill.
 */
export function scatterDecorations(
  seed: number,
  route: Path,
  slots: readonly Point[],
  area: { width: number; height: number },
  spread = { x: 500, y: 400 },
): Decoration[] {
  let state = seed;
  const rand = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const out: Decoration[] = [];
  const clear = (x: number, y: number, lane: number, slot: number) =>
    route.distanceTo({ x, y }) > lane && slots.every((s) => Math.hypot(s.x - x, s.y - y) > slot);
  for (let i = 0; i < 700; i++) {
    const x = -spread.x + rand() * (area.width + 2 * spread.x);
    const y = -spread.y + rand() * (area.height + 2 * spread.y);
    const inside = x > 0 && x < area.width && y > 0 && y < area.height;
    const large = i % 5 === 0;
    // Inside the play area only every second try counts: the map stays calm.
    if (inside && i % 2 === 1) continue;
    if (large && inside && i % 3 !== 0) continue;
    if (!clear(x, y, large ? 80 : 44, large ? 64 : 40)) continue;
    out.push({ x, y, large, pick: rand() });
  }
  return out.sort((a, b) => a.y - b.y);
}
