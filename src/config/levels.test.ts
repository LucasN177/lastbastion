import { describe, expect, it } from 'vitest';
import { modifiersFor, newSave } from '../core/campaign';
import { Path } from '../core/path';
import type { BuildingId, Modifiers, TowerTypeId } from '../core/types';
import { playGreedy, playScripted, type Action } from './autoplay';
import { BUILDINGS } from './base';
import { GAME_HEIGHT, GAME_WIDTH } from './game';
import {
  BRONZE_1,
  BRONZE_2,
  BRONZE_3,
  FUTURE_1,
  FUTURE_2,
  FUTURE_3,
  GUNPOWDER_1,
  GUNPOWDER_2,
  GUNPOWDER_3,
  INDUSTRIAL_1,
  INDUSTRIAL_2,
  INDUSTRIAL_3,
  LEVEL_1,
  LEVEL_2,
  LEVEL_3,
  LEVELS,
  MEDIEVAL_1,
  MEDIEVAL_2,
  MEDIEVAL_3,
  MODERN_1,
  MODERN_2,
  MODERN_3,
} from './levels';
import { ABILITIES } from './abilities';
import { eraIndex, type EraId } from './eras';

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
const BASE = {
  none: {},
  light: { palisade: 1, market: 1 },
  medium: { palisade: 2, smithy: 1, market: 2 },
  /** Just reached the bronze age. */
  bronzeStart: { palisade: 2, smithy: 1, market: 2 },
  bronzeMid: { palisade: 3, smithy: 3, market: 3 },
  /** Just reached the middle ages. */
  medievalStart: { palisade: 2, smithy: 2, market: 2 },
  medievalMid: { palisade: 3, smithy: 3, market: 3 },
  /** Just reached the age of gunpowder. */
  gunpowderStart: { palisade: 4, smithy: 4, market: 4, barracks: 3 },
  gunpowderMid: { palisade: 6, smithy: 6, market: 6, barracks: 5 },
  /** Just reached industrialisation. */
  industrialStart: { palisade: 5, smithy: 5, market: 5, barracks: 4 },
  industrialMid: { palisade: 7, smithy: 7, market: 7, barracks: 6 },
  /** Just reached the modern age. */
  modernStart: { palisade: 6, smithy: 6, market: 6, barracks: 5 },
  modernMid: { palisade: 7, smithy: 7, market: 7, barracks: 6 },
  /** Just reached the future. */
  futureStart: { palisade: 8, smithy: 8, market: 8, barracks: 7 },
  futureMid: { palisade: 10, smithy: 9, market: 9, barracks: 8 },
} satisfies Record<string, Partial<Record<BuildingId, number>>>;

/** Tower mixes a player of each era plausibly builds. */
const MIX = {
  stone: ['slingshot', 'spear', 'fire', 'slingshot', 'spear'],
  bronze: ['archer', 'catapult', 'archer', 'fire', 'catapult'],
  medieval: ['crossbow', 'trebuchet', 'crossbow', 'archer', 'catapult'],
  gunpowder: ['musket', 'cannon', 'musket', 'crossbow', 'trebuchet'],
  industrial: ['gatling', 'howitzer', 'gatling', 'musket', 'cannon'],
  modern: ['sniper', 'rocket', 'sniper', 'gatling', 'howitzer'],
  future: ['laser', 'railgun', 'laser', 'sniper', 'rocket'],
} satisfies Record<string, TowerTypeId[]>;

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

/** A bastion of the given era with its abilities, which the autoplayer then uses. */
function eraModifiers(setup: keyof typeof BASE, era: EraId): Modifiers {
  const save = newSave();
  save.buildings = BASE[setup];
  save.era = era;
  return modifiersFor(save, BUILDINGS, [], Object.values(ABILITIES));
}

describe('era balancing: new towers and base upgrades are needed, old towers fall behind', () => {
  const cases = [
    { level: BRONZE_1, base: 'bronzeStart', old: 'stone', current: 'bronze' },
    { level: BRONZE_2, base: 'bronzeMid', old: 'stone', current: 'bronze', oldBase: 'bronzeStart' },
    { level: BRONZE_3, base: 'bronzeMid', old: 'stone', current: 'bronze' },
    { level: MEDIEVAL_1, base: 'medievalStart', old: 'bronze', current: 'medieval' },
    { level: MEDIEVAL_2, base: 'medievalStart', old: 'bronze', current: 'medieval', oldBase: 'medievalMid' },
    { level: MEDIEVAL_3, base: 'medievalMid', old: 'bronze', current: 'medieval' },
    { level: GUNPOWDER_1, base: 'gunpowderStart', old: 'medieval', current: 'gunpowder' },
    { level: GUNPOWDER_2, base: 'gunpowderMid', old: 'medieval', current: 'gunpowder' },
    { level: GUNPOWDER_3, base: 'gunpowderMid', old: 'medieval', current: 'gunpowder' },
    { level: INDUSTRIAL_1, base: 'industrialStart', old: 'gunpowder', current: 'industrial' },
    { level: INDUSTRIAL_2, base: 'industrialMid', old: 'gunpowder', current: 'industrial' },
    { level: INDUSTRIAL_3, base: 'industrialMid', old: 'gunpowder', current: 'industrial' },
    { level: MODERN_1, base: 'modernStart', old: 'industrial', current: 'modern' },
    { level: MODERN_2, base: 'modernMid', old: 'industrial', current: 'modern' },
    { level: MODERN_3, base: 'modernMid', old: 'industrial', current: 'modern' },
    { level: FUTURE_1, base: 'futureStart', old: 'modern', current: 'future' },
    { level: FUTURE_2, base: 'futureMid', old: 'modern', current: 'future' },
    { level: FUTURE_3, base: 'futureMid', old: 'modern', current: 'future' },
  ] as const;

  it.each(cases.map((c) => [c.level.id, c] as const))('%s', (_id, c) => {
    const won = playGreedy(c.level, eraModifiers(c.base, c.level.era), MIX[c.current], true, true);
    expect(won.status).toBe('won');
    const oldBase = 'oldBase' in c ? c.oldBase : c.base;
    expect(playGreedy(c.level, eraModifiers(oldBase, c.level.era), MIX[c.old], true, true).status).toBe('lost');
  });
});

describe('campaign order', () => {
  it('groups levels by era in timeline order', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(eraIndex(LEVELS[i]!.era)).toBeGreaterThanOrEqual(eraIndex(LEVELS[i - 1]!.era));
    }
  });

  it('has unique level ids', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
  });
});

describe('troop balancing', () => {
  const withTroops = (base: keyof typeof BASE, era: EraId = 'stone'): Modifiers => {
    const save = newSave();
    save.buildings = { ...BASE[base], barracks: 1 };
    save.era = era;
    return modifiersFor(save, BUILDINGS, [], Object.values(ABILITIES));
  };
  const TROOP_MIX = {
    stone: ['camp', 'slingshot', 'spear', 'fire', 'slingshot', 'spear'],
    bronze: ['spearmen', 'archer', 'catapult', 'archer', 'fire', 'catapult'],
    medieval: ['knights', 'crossbow', 'trebuchet', 'crossbow', 'archer', 'catapult'],
  } satisfies Record<string, TowerTypeId[]>;

  it.each([
    [LEVEL_3, 'medium', 'stone'],
    [BRONZE_2, 'bronzeStart', 'bronze'],
    [BRONZE_3, 'bronzeStart', 'bronze'],
    [MEDIEVAL_3, 'medievalMid', 'medieval'],
  ] as const)('a barracks in the mix wins %s', (level, base, era) => {
    expect(playGreedy(level, withTroops(base, era), TROOP_MIX[era], true, true).status).toBe('won');
  });

  it('troops do not make the base upgrades unnecessary', () => {
    expect(playGreedy(LEVEL_3, withTroops('none'), TROOP_MIX.stone).status).toBe('lost');
  });
});
