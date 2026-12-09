import { describe, expect, it } from 'vitest';
import { Path } from './path';

const path = new Path([
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 50 },
]);

describe('Path', () => {
  it('measures its total length', () => {
    expect(path.length).toBe(150);
  });

  it('interpolates positions across segments', () => {
    expect(path.positionAt(50)).toEqual({ x: 50, y: 0 });
    expect(path.positionAt(125)).toEqual({ x: 100, y: 25 });
  });

  it('clamps positions to the ends', () => {
    expect(path.positionAt(-10)).toEqual({ x: 0, y: 0 });
    expect(path.positionAt(999)).toEqual({ x: 100, y: 50 });
  });

  it('computes the distance from a point to the path', () => {
    expect(path.distanceTo({ x: 50, y: 30 })).toBe(30);
    expect(path.distanceTo({ x: 130, y: 25 })).toBe(30);
  });

  it('rejects paths with fewer than two points', () => {
    expect(() => new Path([{ x: 0, y: 0 }])).toThrow();
  });
});
