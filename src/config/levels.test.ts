import { describe, expect, it } from 'vitest';
import { modifiersFor, newSave } from '../core/campaign';
import { Path } from '../core/path';
import type { BuildingId, Modifiers } from '../core/types';
import { playGreedy, playScripted, type Action } from './autoplay';
import { BUILDINGS } from './base';
import { GAME_HEIGHT, GAME_WIDTH } from './game';
import { LEVEL_1, LEVEL_2, LEVEL_3, LEVELS } from './levels';

const WEAK_BUILD: Action[] = [
  ['s3', 'slingshot'],
  ['s4', 'slingshot'],
  ['s6', 'spear'],
  ['s8', 'spear'],
  ['s1', 'slingshot'],
  ['s9', 'spear'],
];

const STRONG_BUILD: Action[] = [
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

/** Base upgrade states a player plausibly has at each point of the campaign. */
const BASE: Record<'none' | 'light' | 'medium', Partial<Record<BuildingId, number>>> = {
  none: {},
  light: { palisade: 1, market: 1 },
  medium: { palisade: 2, smithy: 1, market: 2 },
};

function modifiers(setup: keyof typeof BASE): Modifiers {
  const save = newSave();
  save.buildings = BASE[setup];
  return modifiersFor(save, BUILDINGS);
}

describe.each(LEVELS.map((level) => [level.id, level] as const))('level %s layout', (_id, level) => {
  const path = new Path(level.path);

  it('keeps build slots off the path, apart and inside the play area', () => {
    for (const slot of level.slots) {
      expect(path.distanceTo(slot), slot.id).toBeGreaterThanOrEqual(55);
      expect(slot.x).toBeGreaterThan(40);
      expect(slot.x).toBeLessThan(GAME_WIDTH - 40);
      expect(slot.y).toBeGreaterThan(110);
      expect(slot.y).toBeLessThan(GAME_HEIGHT - 40);
      for (const other of level.slots) {
        if (other !== slot) expect(Math.hypot(other.x - slot.x, other.y - slot.y), `${slot.id}-${other.id}`).toBeGreaterThanOrEqual(84);
      }
    }
  });

  it('has unique slot ids', () => {
    expect(new Set(level.slots.map((s) => s.id)).size).toBe(level.slots.length);
  });
});

describe('balancing', () => {
  it('level 1 is lost without towers', () => {
    expect(playScripted(LEVEL_1, []).status).toBe('lost');
  });

  it('level 1 is not trivial: six un-upgraded towers are not enough', () => {
    expect(playScripted(LEVEL_1, WEAK_BUILD).status).toBe('lost');
  });

  it('level 1 can be won without base upgrades by a good build', () => {
    expect(playScripted(LEVEL_1, STRONG_BUILD).status).toBe('won');
  });

  it('level 2 needs tower upgrades without base upgrades', () => {
    expect(playGreedy(LEVEL_2, modifiers('none'), undefined, false).status).toBe('lost');
  });

  it('level 2 is won comfortably with a lightly upgraded base', () => {
    const game = playGreedy(LEVEL_2, modifiers('light'));
    expect(game.status).toBe('won');
    expect(game.baseHp / game.maxBaseHp).toBeGreaterThanOrEqual(0.5);
  });

  it('level 3 cannot be won without base upgrades', () => {
    expect(playGreedy(LEVEL_3, modifiers('none')).status).toBe('lost');
  });

  it('level 3 is won with a moderately upgraded base', () => {
    expect(playGreedy(LEVEL_3, modifiers('medium')).status).toBe('won');
  });
});
