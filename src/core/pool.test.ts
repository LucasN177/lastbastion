import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../config/abilities';
import { ENEMIES } from '../config/enemies';
import { LEVELS } from '../config/levels';
import { TOWERS } from '../config/towers';
import { baseModifiers, Game, TICK, type Projectile } from './game';
import { Pool } from './pool';

describe('Pool', () => {
  it('hands out released objects before creating new ones', () => {
    let created = 0;
    const pool = new Pool(() => ({ n: created++ }));
    const a = pool.acquire();
    pool.release(a);
    expect(pool.acquire()).toBe(a);
    expect(pool.acquire()).not.toBe(a);
    expect(created).toBe(2);
  });

  it('keeps at most `limit` objects', () => {
    const pool = new Pool(() => ({}), 2);
    for (let i = 0; i < 5; i++) pool.release({});
    expect(pool.size).toBe(2);
  });
});

describe('projectile reuse', () => {
  it('fires many shots with only a handful of projectile objects', () => {
    const game = new Game(LEVELS[0]!, { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES }, baseModifiers());
    game.coins = 1000;
    for (const slot of game.level.slots.slice(0, 5)) game.build(slot.id, 'slingshot');
    game.startNextWave();
    const objects = new Set<Projectile>();
    let shots = 0;
    for (let t = 0; t < 60 * 120 && !game.isCalm; t++) {
      for (const event of game.update(TICK)) {
        if (event.type !== 'towerFired') continue;
        shots++;
        objects.add(event.projectile);
      }
    }
    expect(shots).toBeGreaterThan(30);
    expect(objects.size).toBeLessThan(shots / 3);
  });
});
