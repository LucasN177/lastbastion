import { describe, expect, it } from 'vitest';
import { buildCost, Game, TICK, upgradeCost } from '../core/game';
import { Path } from '../core/path';
import type { TowerTypeId } from '../core/types';
import { ENEMIES } from './enemies';
import { GAME_HEIGHT, GAME_WIDTH } from './game';
import { LEVEL_1 } from './levels';
import { TOWERS } from './towers';

const catalog = { enemies: ENEMIES, towers: TOWERS };

type Action = [slot: string, tower: TowerTypeId] | [slot: string, 'upgrade'];

/**
 * Plays the level headlessly: performs the actions in order as soon as they are
 * affordable and starts each wave once the previous one is cleared.
 */
export function autoplay(actions: Action[]): Game {
  const game = new Game(LEVEL_1, catalog);
  const queue = [...actions];
  for (let t = 0; t < 1200 && !game.isOver; t += TICK) {
    while (queue.length > 0) {
      const [slot, what] = queue[0]!;
      const tower = game.towerAt(slot);
      const cost = what === 'upgrade' ? (tower ? upgradeCost(tower) : undefined) : buildCost(TOWERS[what]);
      if (cost === undefined || game.coins < cost) break;
      if (what === 'upgrade') game.upgrade(slot);
      else game.build(slot, what);
      queue.shift();
    }
    if (game.canStartWave && game.enemies.length === 0) game.startNextWave();
    game.update();
  }
  return game;
}

export const WEAK_BUILD: Action[] = [
  ['s3', 'slingshot'],
  ['s4', 'slingshot'],
  ['s6', 'spear'],
  ['s8', 'spear'],
  ['s1', 'slingshot'],
  ['s9', 'spear'],
];

export const STRONG_BUILD: Action[] = [
  ['s3', 'slingshot'],
  ['s4', 'slingshot'],
  ['s6', 'spear'],
  ['s1', 'slingshot'],
  ['s3', 'upgrade'],
  ['s4', 'upgrade'],
  ['s8', 'fire'],
  ['s6', 'upgrade'],
  ['s9', 'spear'],
  ['s7', 'slingshot'],
  ['s8', 'upgrade'],
  ['s2', 'spear'],
  ['s10', 'fire'],
  ['s3', 'upgrade'],
  ['s4', 'upgrade'],
  ['s6', 'upgrade'],
  ['s9', 'upgrade'],
  ['s5', 'spear'],
  ['s8', 'upgrade'],
  ['s9', 'upgrade'],
  ['s1', 'upgrade'],
  ['s7', 'upgrade'],
  ['s10', 'upgrade'],
];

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

  it('is not trivial: six un-upgraded towers are not enough', () => {
    expect(autoplay(WEAK_BUILD).status).toBe('lost');
  });

  it('can be won with upgrades and a mix of damage types', () => {
    expect(autoplay(STRONG_BUILD).status).toBe('won');
  });
});
