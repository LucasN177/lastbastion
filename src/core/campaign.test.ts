import { ABILITIES } from '../config/abilities';
import { RESEARCH } from '../config/research';
import { baseModifiers } from './game';
import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../config/base';
import {
  advanceEra,
  buildingName,
  buildingUpgradeCost,
  checkEraAdvance,
  isLevelUnlocked,
  buyResearch,
  migrate,
  researchState,
  modifiersFor,
  newSave,
  recordResult,
  SAVE_VERSION,
  starsFor,
  upgradeBuilding,
  type LevelResult,
} from './campaign';
import type { EraId } from '../config/eras';
import type { LevelDefinition } from './types';

const level = (id: string, reward = 100, era: EraId = 'stone'): LevelDefinition => ({
  id,
  name: id,
  reward,
  era,
  startCoins: 100,
  baseHp: 20,
  path: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
  ],
  slots: [],
  waves: [],
});

const win = (baseHp: number, maxBaseHp = 20): LevelResult => ({ won: true, baseHp, maxBaseHp, wavesCleared: 8 });

describe('stars', () => {
  it.each([
    [20, 3],
    [18, 3],
    [17, 2],
    [10, 2],
    [9, 1],
    [1, 1],
  ] as const)('%i of 20 HP gives %i stars', (hp, stars) => {
    expect(starsFor(win(hp))).toBe(stars);
  });

  it('gives no stars for a loss', () => {
    expect(starsFor({ won: false, baseHp: 0, maxBaseHp: 20, wavesCleared: 3 })).toBe(0);
  });
});

describe('recordResult', () => {
  it('pays the full reward scaled by stars on the first win', () => {
    const save = newSave();
    expect(recordResult(save, level('a'), win(20))).toEqual({ stars: 3, reward: 150, firstWin: true, improvedStars: true });
    expect(save.coins).toBe(150);
    expect(save.levels.a).toEqual({ stars: 3, wins: 1 });
  });

  it('pays a share on replays plus any star improvement, and keeps the best stars', () => {
    const save = newSave();
    recordResult(save, level('a'), win(5)); // 1 star: 100
    expect(recordResult(save, level('a'), win(20)).reward).toBe(30 + 50); // replay share + 1★→3★
    expect(recordResult(save, level('a'), win(5)).reward).toBe(30);
    expect(save.levels.a).toEqual({ stars: 3, wins: 3 });
    expect(save.coins).toBe(100 + 80 + 30);
  });

  it('pays a little per cleared wave for a loss', () => {
    const save = newSave();
    const result = recordResult(save, level('a'), { won: false, baseHp: 0, maxBaseHp: 20, wavesCleared: 4 });
    expect(result.reward).toBe(20);
    expect(save.levels.a).toEqual({ stars: 0, wins: 0 });
  });
});

describe('unlocking', () => {
  it('unlocks a level once the previous one is won', () => {
    const levels = [level('a'), level('b'), level('c')];
    const save = newSave();
    expect([0, 1, 2].map((i) => isLevelUnlocked(save, levels, i))).toEqual([true, false, false]);
    recordResult(save, levels[0]!, { won: false, baseHp: 0, maxBaseHp: 20, wavesCleared: 2 });
    expect(isLevelUnlocked(save, levels, 1)).toBe(false);
    recordResult(save, levels[0]!, win(10));
    expect([0, 1, 2].map((i) => isLevelUnlocked(save, levels, i))).toEqual([true, true, false]);
  });
});

describe('base buildings', () => {
  it('upgrades buildings for coins up to the last level of the era', () => {
    const save = newSave();
    save.coins = 600;
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: true });
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: true });
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: true });
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: false, reason: 'eraLocked' });
    expect(save.coins).toBe(600 - 80 - 180 - 320);
    expect(upgradeBuilding(save, BUILDINGS.smithy)).toEqual({ ok: false, reason: 'notEnoughCoins' });
  });

  it('turns building levels into in-level modifiers', () => {
    const save = newSave();
    expect(modifiersFor(save, BUILDINGS)).toEqual(baseModifiers());
    save.buildings = { palisade: 2, smithy: 1, market: 3, barracks: 2 };
    expect(modifiersFor(save, BUILDINGS)).toMatchObject({ damage: 1.1, bonusBaseHp: 10, bonusStartCoins: 100, troopHp: 1.15 });
  });
});

describe('migrate', () => {
  it('starts fresh for missing, broken or future data', () => {
    expect(migrate(undefined)).toEqual(newSave());
    expect(migrate('nonsense')).toEqual(newSave());
    expect(migrate({ version: SAVE_VERSION + 1, coins: 999 })).toEqual(newSave());
  });

  it('keeps valid data and repairs invalid fields', () => {
    const save = migrate({ version: 1, coins: 42.7, levels: { a: { stars: 2, wins: 1 } }, buildings: 'x', era: 'stone' });
    expect(save).toEqual({ version: SAVE_VERSION, coins: 42, levels: { a: { stars: 2, wins: 1 } }, buildings: {}, era: 'stone', research: [] });
  });

  it('survives a JSON round trip', () => {
    const save = newSave();
    save.coins = 77;
    save.buildings.market = 1;
    expect(migrate(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });
});

describe('eras', () => {
  const levels = [level('a'), level('b'), level('c', 100, 'bronze'), level('d', 100, 'bronze'), level('e', 100, 'medieval')];
  const winAll = (save: ReturnType<typeof newSave>, ids: string[]) =>
    ids.forEach((id) => recordResult(save, levels.find((l) => l.id === id)!, win(20)));

  it('locks the next era until every level of the current one is won', () => {
    const save = newSave();
    save.coins = 10_000;
    winAll(save, ['a']);
    expect(checkEraAdvance(save, levels)).toMatchObject({ ok: false, reason: 'levelsMissing' });
    winAll(save, ['b']);
    expect(checkEraAdvance(save, levels)).toMatchObject({ ok: true, era: { id: 'bronze' } });
  });

  it('charges the era cost on advance', () => {
    const save = newSave();
    winAll(save, ['a', 'b']);
    save.coins = 399;
    expect(advanceEra(save, levels)).toMatchObject({ ok: false, reason: 'notEnoughCoins' });
    save.coins = 450;
    expect(advanceEra(save, levels).ok).toBe(true);
    expect(save.era).toBe('bronze');
    expect(save.coins).toBe(50);
  });

  it('keeps the first level of an era locked until the era is reached', () => {
    const save = newSave();
    winAll(save, ['a', 'b']);
    expect(isLevelUnlocked(save, levels, 2)).toBe(false);
    save.era = 'bronze';
    expect(isLevelUnlocked(save, levels, 2)).toBe(true);
    expect(isLevelUnlocked(save, levels, 3)).toBe(false);
  });

  it('does not advance into eras without levels', () => {
    const save = newSave();
    save.era = 'medieval';
    save.coins = 100_000;
    winAll(save, ['e']);
    expect(checkEraAdvance(save, levels)).toMatchObject({ ok: false, reason: 'comingSoon', era: { id: 'gunpowder' } });
  });

  it('unlocks further building levels and names with each era', () => {
    const save = newSave();
    save.coins = 100_000;
    save.buildings.palisade = 3;
    expect(buildingUpgradeCost(save, BUILDINGS.palisade)).toBeUndefined();
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: false, reason: 'eraLocked' });
    save.era = 'bronze';
    expect(upgradeBuilding(save, BUILDINGS.palisade)).toEqual({ ok: true });
    expect(buildingName(BUILDINGS.palisade, 'stone')).toBe('Palisade');
    expect(buildingName(BUILDINGS.palisade, 'bronze')).toBe('Lehmmauer');
    expect(buildingName(BUILDINGS.palisade, 'medieval')).toBe('Steinmauer');
    expect(buildingName(BUILDINGS.palisade, 'industrial')).toBe('Festungsring');
    expect(buildingName(BUILDINGS.palisade, 'modern')).toBe('Betonbunker');
    expect(buildingName(BUILDINGS.palisade, 'future')).toBe('Schildwall');
  });

  it('repairs an unknown era in a save', () => {
    expect(migrate({ version: 1, coins: 0, levels: {}, buildings: {}, era: 'steam' }).era).toBe('stone');
  });
});

describe('research', () => {
  const node = (id: string) => RESEARCH.find((r) => r.id === id)!;

  it('needs the era, the parent node and the coins', () => {
    const save = newSave();
    save.coins = 1000;
    expect(researchState(save, node('counterweights'))).toBe('eraLocked');
    expect(buyResearch(save, node('lookouts'))).toEqual({ ok: false, reason: 'requires' });
    expect(buyResearch(save, node('flintTips'))).toEqual({ ok: true });
    expect(buyResearch(save, node('flintTips'))).toEqual({ ok: false, reason: 'done' });
    expect(buyResearch(save, node('lookouts'))).toEqual({ ok: true });
    expect(save.coins).toBe(1000 - 120 - 220);
    save.coins = 0;
    expect(buyResearch(save, node('pitch'))).toEqual({ ok: false, reason: 'notEnoughCoins' });
  });

  it('turns research and the era into modifiers and abilities', () => {
    const save = newSave();
    save.research = ['flintTips', 'lookouts', 'heavyStones', 'rockfallMastery'];
    const all = Object.values(ABILITIES);
    const m = modifiersFor(save, BUILDINGS, RESEARCH, all);
    expect(m.typeDamage).toEqual({ pierce: 1.15, blunt: 1.15, fire: 1 });
    expect(m.range).toBeCloseTo(1.08);
    expect(m.abilityPower).toBeCloseTo(1.25);
    expect(m.abilities).toEqual(['rockfall']);
    save.era = 'medieval';
    expect(modifiersFor(save, BUILDINGS, RESEARCH, all).abilities).toEqual(['rockfall', 'fireArrows', 'portcullis']);
  });

  it('has a valid tree: unique ids, parents of the same era, unique positions', () => {
    const ids = new Set(RESEARCH.map((r) => r.id));
    expect(ids.size).toBe(RESEARCH.length);
    const positions = new Set(RESEARCH.map((r) => `${r.era}:${r.row}:${r.column}`));
    expect(positions.size).toBe(RESEARCH.length);
    for (const r of RESEARCH) for (const parent of r.requires) expect(node(parent).era).toBe(r.era);
  });
});
