import { describe, expect, it } from 'vitest';
import { Game, TICK } from '../core/game';
import { Path } from '../core/path';
import type { TowerTypeId } from '../core/types';
import { ENEMIES } from './enemies';
import { GAME_HEIGHT, GAME_WIDTH } from './game';
import { LEVEL_1 } from './levels';
import { TOWERS } from './towers';

const catalog = { enemies: ENEMIES, towers: TOWERS };

/** Plays the level headlessly: build whatever is affordable, start waves as soon as allowed. */
function autoplay(plan: [string, TowerTypeId][]): Game {
  const game = new Game(LEVEL_1, catalog);
  const queue = [...plan];
  for (let t = 0; t < 600 && !game.isOver; t += TICK) {
    while (queue.length > 0 && game.coins >= TOWERS[queue[0]![1]].cost) {
      const [slot, tower] = queue.shift()!;
      game.build(slot, tower);
    }
    if (game.canStartWave && game.enemies.length === 0) game.startNextWave();
    game.update();
  }
  return game;
}

describe('level 1', () => {
  const path = new Path(LEVEL_1.path);

  it('keeps build slots off the path and inside the play area', () => {
    for (const slot of LEVEL_1.slots) {
      expect(path.distanceTo(slot), slot.id).toBeGreaterThanOrEqual(55);
      expect(slot.x).toBeGreaterThan(40);
      expect(slot.x).toBeLessThan(GAME_WIDTH - 40);
      expect(slot.y).toBeGreaterThan(110);
      expect(slot.y).toBeLessThan(GAME_HEIGHT - 40);
    }
  });

  it('is lost without towers', () => {
    expect(autoplay([]).status).toBe('lost');
  });

  it('is not trivial: four towers are not enough', () => {
    const game = autoplay([
      ['s3', 'slingshot'],
      ['s4', 'slingshot'],
      ['s6', 'spear'],
      ['s8', 'spear'],
    ]);
    expect(game.status).toBe('lost');
  });

  it('can be won with a sensible build', () => {
    const game = autoplay([
      ['s3', 'slingshot'],
      ['s4', 'slingshot'],
      ['s6', 'spear'],
      ['s1', 'slingshot'],
      ['s8', 'spear'],
      ['s7', 'slingshot'],
      ['s9', 'spear'],
      ['s2', 'spear'],
      ['s10', 'slingshot'],
      ['s5', 'spear'],
    ]);
    expect(game.status).toBe('won');
  });
});
