import { describe, expect, it } from 'vitest';
import { LEVELS } from '../config/levels';
import { TUTORIAL_LEVEL } from '../config/tutorial';
import { Path } from '../core/path';
import { LANE_BAND, lanePieces, scatterDecorations } from './mapLayout';

describe('lane pieces', () => {
  const route = [
    { x: -40, y: 200 },
    { x: 300, y: 200 },
    { x: 300, y: 520 },
    { x: 640, y: 520 },
  ];

  it('covers each segment exactly with world-aligned strip tiles', () => {
    const pieces = lanePieces(route)!;
    const first = pieces.filter((p) => p.id === 'laneH' && p.y === 200 - LANE_BAND / 2);
    expect(first[0]).toEqual({ id: 'laneH', x: -64, y: 164, crop: { x: 24, y: 0, w: 40, h: LANE_BAND } });
    expect(first.reduce((sum, p) => sum + p.crop!.w, 0)).toBe(340);
    expect(first.every((p) => p.x % 64 === 0)).toBe(true);
    const down = pieces.filter((p) => p.id === 'laneV');
    expect(down.reduce((sum, p) => sum + p.crop!.h, 0)).toBe(320);
  });

  it('puts a corner on every turn, named by its open sides, after the strips', () => {
    const pieces = lanePieces(route)!;
    const corners = pieces.filter((p) => p.id.startsWith('corner'));
    // At (300, 200) the lane comes from the west and leaves south; at (300, 520) from the north to the east.
    expect(corners).toEqual([
      { id: 'cornerSW', x: 264, y: 164 },
      { id: 'cornerNE', x: 264, y: 484 },
    ]);
    expect(pieces.slice(-2)).toEqual(corners);
  });

  it('skips straight-through waypoints and gives up on diagonals', () => {
    expect(lanePieces([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }])!.some((p) => p.id.startsWith('corner'))).toBe(false);
    expect(lanePieces([{ x: 0, y: 0 }, { x: 100, y: 50 }])).toBeUndefined();
  });

  it('fits every level route', () => {
    for (const level of [...LEVELS, TUTORIAL_LEVEL]) expect(lanePieces(level.path), level.id).toBeDefined();
  });
});

describe('decorations', () => {
  const level = LEVELS[0]!;
  const route = new Path(level.path);
  const area = { width: 1280, height: 720 };

  it('are the same for the same seed and keep clear of lane and slots', () => {
    const decos = scatterDecorations(7, route, level.slots, area);
    expect(scatterDecorations(7, route, level.slots, area)).toEqual(decos);
    expect(decos.length).toBeGreaterThan(50);
    for (const d of decos) {
      expect(route.distanceTo(d)).toBeGreaterThan(44);
      for (const s of level.slots) expect(Math.hypot(s.x - d.x, s.y - d.y)).toBeGreaterThan(40);
    }
    expect(decos.map((d) => d.y)).toEqual([...decos.map((d) => d.y)].sort((a, b) => a - b));
  });
});
