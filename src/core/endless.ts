import type { EnemyTypeId, LevelDefinition, WaveDefinition } from './types';

/** Past the level's own waves, every this many waves a boss joins. */
export const BOSS_EVERY = 10;

/** How many of the level's last waves are cycled once its own waves run out. */
const CYCLE = 3;

/** Enemy health multiplier `extra` waves past the level's own ones: slow at first, then ever faster. */
export function endlessHpScale(extra: number): number {
  if (extra <= 0) return 1;
  return Math.round((1 + 0.08 * extra + 0.003 * extra * extra) * 100) / 100;
}

/** The first boss the level's waves bring, if any. */
function levelBoss(waves: readonly WaveDefinition[], isBoss: (id: EnemyTypeId) => boolean): EnemyTypeId | undefined {
  return waves.flatMap((w) => w.groups).find((g) => isBoss(g.enemy))?.enemy;
}

/**
 * Wave `wave` (1-based) of an endless run on a level. It opens with the level's
 * own waves, then cycles its last few with tougher and more numerous enemies.
 * Deterministic, so a resumed run continues identically.
 */
export function endlessWave(waves: readonly WaveDefinition[], wave: number, isBoss: (id: EnemyTypeId) => boolean): WaveDefinition {
  if (wave <= waves.length) return waves[wave - 1]!;
  const extra = wave - waves.length;
  const cycle = Math.min(CYCLE, waves.length);
  const template = waves[waves.length - cycle + ((extra - 1) % cycle)]!;
  const more = 1 + 0.04 * extra;
  const faster = Math.max(0.6, 1 - 0.01 * extra);
  const groups = template.groups
    .filter((g) => !isBoss(g.enemy))
    .map((g) => ({ ...g, count: Math.round(g.count * more), interval: g.interval * faster }));
  const boss = levelBoss(waves, isBoss);
  if (boss && wave % BOSS_EVERY === 0) groups.push({ enemy: boss, count: Math.ceil(extra / BOSS_EVERY), interval: 6, delay: 8 });
  return { groups, hpScale: endlessHpScale(extra) };
}

/** An endless run on the map and waves of `base`. */
export function endlessLevel(base: LevelDefinition): LevelDefinition {
  return { ...base, id: endlessId(base.era), name: `Endlos: ${base.name}`, reward: 0, endless: true };
}

export function endlessId(era: string): string {
  return `endless-${era}`;
}

/** Campaign coins per wave beyond the previous record. */
export const ENDLESS_REWARD_PER_WAVE = 6;

/** Coins for a finished run: only new ground pays, so replaying old waves cannot be farmed. */
export function endlessReward(previousBest: number, wavesCleared: number): number {
  return Math.max(0, wavesCleared - previousBest) * ENDLESS_REWARD_PER_WAVE;
}
