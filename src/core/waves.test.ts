import { describe, expect, it } from 'vitest';
import { WaveSpawner } from './waves';

describe('WaveSpawner', () => {
  it('spawns groups at their interval and delay', () => {
    const spawner = new WaveSpawner({
      groups: [
        { enemy: 'tribesman', count: 3, interval: 1 },
        { enemy: 'wolf', count: 2, interval: 1, delay: 0.5 },
      ],
    });
    expect(spawner.total).toBe(5);
    expect(spawner.update(0)).toEqual(['tribesman']);
    expect(spawner.update(0.5)).toEqual(['wolf']);
    expect(spawner.update(0.5)).toEqual(['tribesman']);
    expect(spawner.done).toBe(false);
    expect(spawner.update(10)).toEqual(['wolf', 'tribesman']);
    expect(spawner.done).toBe(true);
    expect(spawner.update(1)).toEqual([]);
  });
});
