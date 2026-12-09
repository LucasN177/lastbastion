export interface Point {
  x: number;
  y: number;
}

interface Segment {
  from: Point;
  to: Point;
  start: number;
  length: number;
}

/** A polyline enemies walk along, measured by distance from its start. */
export class Path {
  readonly length: number;
  private readonly segments: Segment[];

  constructor(readonly waypoints: readonly Point[]) {
    if (waypoints.length < 2) throw new Error('A path needs at least two waypoints');
    this.segments = [];
    let start = 0;
    for (let i = 1; i < waypoints.length; i++) {
      const from = waypoints[i - 1]!;
      const to = waypoints[i]!;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      this.segments.push({ from, to, start, length });
      start += length;
    }
    this.length = start;
  }

  /** Position at `distance` along the path, clamped to its ends. */
  positionAt(distance: number): Point {
    return this.placeAt(distance, { x: 0, y: 0 });
  }

  /** Like `positionAt`, but writes into `out` instead of creating a point (per-tick use). */
  placeAt<T extends Point>(distance: number, out: T): T {
    const d = Math.min(Math.max(distance, 0), this.length);
    let segment = this.segments[this.segments.length - 1]!;
    for (const s of this.segments) {
      if (d <= s.start + s.length) {
        segment = s;
        break;
      }
    }
    const t = segment.length === 0 ? 0 : (d - segment.start) / segment.length;
    out.x = segment.from.x + (segment.to.x - segment.from.x) * t;
    out.y = segment.from.y + (segment.to.y - segment.from.y) * t;
    return out;
  }

  /** Shortest distance from `point` to any part of the path. */
  distanceTo(point: Point): number {
    return this.closest(point).gap;
  }

  /** The point on the path nearest to `point`. */
  nearestPoint(point: Point): Point {
    return this.positionAt(this.closest(point).along);
  }

  private closest(point: Point): { gap: number; along: number } {
    let best = { gap: Infinity, along: 0 };
    for (const { from, to, length, start } of this.segments) {
      const t =
        length === 0
          ? 0
          : Math.min(1, Math.max(0, ((point.x - from.x) * (to.x - from.x) + (point.y - from.y) * (to.y - from.y)) / (length * length)));
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      const gap = Math.hypot(point.x - x, point.y - y);
      if (gap < best.gap) best = { gap, along: start + t * length };
    }
    return best;
  }
}
