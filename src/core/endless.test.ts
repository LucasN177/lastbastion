import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../config/abilities';
import { ENEMIES } from '../config/enemies';
import { LEVELS } from '../config/levels';
import { TOWERS, towersForEra } from '../config/towers';
import type { EraId } from '../config/eras';
import { BOSS_EVERY, endlessHpScale, endlessLevel, endlessReward, endlessWave } from './endless';
import { BUILDINGS } from '../config/base';
import { RESEARCH } from '../config/research';
import { buyResearch, modifiersFor, newSave, upgradeBuilding } from './campaign';
import { baseModifiers, Game, TICK } from './game';

const catalog = { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES };
const isBoss = (id: keyof typeof ENEMIES) => Boolean(ENEMIES[id].boss);
const lastLevel = (era: EraId) => LEVELS.filter((l) => l.era === era).at(-1)!;

function endlessGame(era: EraId): Game {
  return new Game(endlessLevel(lastLevel(era)), catalog, baseModifiers());
}

/** Fills the slots with the era's best ranged tower, then upgrades the weakest one. */
function playBetweenWaves(game: Game, era: EraId): void {
  const types = towersForEra(era);
  for (const slot of game.level.slots) {
    if (game.towerAt(slot.id)) continue;
    if (!game.build(slot.id, types[(slot.x + slot.y) % types.length]!).ok) break;
  }
  for (;;) {
    const weakest = [...game.towers].sort((a, b) => a.level - b.level)[0];
    if (!weakest || !game.upgrade(weakest.slotId).ok) break;
  }
}

/** The bastion of a player who bought everything their era offers. */
function developedModifiers(era: EraId) {
  const save = { ...newSave(), era, coins: 1e9 };
  for (const building of Object.values(BUILDINGS)) while (upgradeBuilding(save, building).ok);
  for (let pass = 0; pass < 5; pass++) for (const node of RESEARCH) buyResearch(save, node);
  return modifiersFor(save, BUILDINGS, RESEARCH, Object.values(ABILITIES));
}

/** Waves survived by a simple player with a fully developed bastion. */
function survivedWaves(era: EraId): number {
  const game = new Game(endlessLevel(lastLevel(era)), catalog, developedModifiers(era));
  while (game.status !== 'lost' && game.wave < 150) {
    playBetweenWaves(game, era);
    game.startNextWave();
    for (let t = 0; t < 60 * 900 && !game.isCalm && !game.isOver; t++) game.update(TICK);
  }
  return game.status === 'lost' ? game.wave - 1 : game.wave;
}

describe('endless runs', () => {
  it('open with the level’s own waves, then never run out and never end in a win', () => {
    const base = lastLevel('stone');
    const game = endlessGame('stone');
    expect(game.totalWaves).toBe(Infinity);
    expect(game.waveAt(1)).toBe(base.waves[0]);
    expect(game.waveAt(base.waves.length)).toBe(base.waves.at(-1));
    expect(game.waveAt(500)?.groups.length).toBeGreaterThan(0);
  });

  it('get harder with every extra wave', () => {
    for (let w = 1; w < 80; w++) expect(endlessHpScale(w + 1)).toBeGreaterThan(endlessHpScale(w));
    const waves = lastLevel('stone').waves;
    const count = (w: number) => endlessWave(waves, w, isBoss).groups.reduce((n, g) => n + g.count, 0);
    expect(count(waves.length + 31)).toBeGreaterThan(count(waves.length + 1));
  });

  it('bring a boss every few waves past the level', () => {
    const waves = lastLevel('stone').waves;
    const boss = (w: number) => endlessWave(waves, w, isBoss).groups.some((g) => isBoss(g.enemy));
    const first = Math.ceil((waves.length + 1) / BOSS_EVERY) * BOSS_EVERY;
    expect(boss(first)).toBe(true);
    expect(boss(first + 1)).toBe(false);
  });

  it('spawn enemies with scaled health and leave the catalog alone', () => {
    const game = endlessGame('stone');
    const extra = 12;
    game.wave = game.level.waves.length + extra - 1;
    game.startNextWave();
    for (let t = 0; t < 900 && game.enemies.length === 0; t++) game.update(TICK);
    const enemy = game.enemies[0]!;
    expect(enemy.type.hp).toBe(Math.round(ENEMIES[enemy.type.id].hp * endlessHpScale(extra)));
    expect(enemy.hp).toBe(enemy.type.hp);
    expect(ENEMIES.tribesman.hp).toBe(55);
  });

  it('only pay for waves beyond the record', () => {
    expect(endlessReward(0, 12)).toBeGreaterThan(0);
    expect(endlessReward(12, 12)).toBe(0);
    expect(endlessReward(12, 8)).toBe(0);
    expect(endlessReward(12, 15)).toBe(endlessReward(0, 3));
  });

  it.each(['stone', 'bronze', 'medieval'] as const)('a strong defense outlasts the level in the %s age, but falls eventually', (era) => {
    const waves = survivedWaves(era);
    expect(waves).toBeGreaterThan(lastLevel(era).waves.length + 5);
    expect(waves).toBeLessThan(80);
  });
});
