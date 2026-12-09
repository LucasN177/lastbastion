import { describe, expect, it } from 'vitest';
import { gateYaw, modelEra } from './bastion3d';

describe('bastion3d', () => {
  it('turns the gate against the arriving path, a little towards the viewer', () => {
    // Path arrives moving right: the gate faces left (-x) and slightly to the front (+z).
    const yaw = gateYaw(1, 0);
    expect(Math.sin(yaw)).toBeLessThan(-0.8);
    expect(Math.cos(yaw)).toBeGreaterThan(0);
    // Moving left: gate faces right, still towards the viewer.
    expect(Math.sin(gateYaw(-1, 0))).toBeGreaterThan(0.8);
    expect(Math.cos(gateYaw(-1, 0))).toBeGreaterThan(0);
  });

  it('uses the latest model up to the era', () => {
    expect(modelEra('stone')).toBe('stone');
    expect(modelEra('medieval')).toBe('medieval');
    expect(modelEra('future')).toBe('medieval');
  });
});
