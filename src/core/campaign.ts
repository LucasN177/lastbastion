import type { EraId } from '../config/eras';
import type { BuildingDefinition, BuildingId, LevelDefinition, Modifiers } from './types';

/**
 * Campaign progress: everything that persists between levels. Pure logic; the
 * functions mutate the passed save object, persistence lives in `src/storage.ts`.
 */

export const SAVE_VERSION = 1;

export type Stars = 0 | 1 | 2 | 3;

export interface LevelProgress {
  /** Best result so far. */
  stars: Stars;
  wins: number;
}

export interface SaveData {
  version: number;
  /** Campaign coins, spent on the base. */
  coins: number;
  levels: Record<string, LevelProgress>;
  /** Number of purchased levels per building (0 = not built). */
  buildings: Partial<Record<BuildingId, number>>;
  era: EraId;
}

export interface LevelResult {
  won: boolean;
  baseHp: number;
  maxBaseHp: number;
  /** Waves fully survived. */
  wavesCleared: number;
}

/** Share of the reward paid when replaying a level that was already won. */
export const REPLAY_SHARE = 0.3;
/** Coins per survived wave when a level is lost, so players are never fully stuck. */
export const LOSS_COINS_PER_WAVE = 5;

export function newSave(): SaveData {
  return { version: SAVE_VERSION, coins: 0, levels: {}, buildings: {}, era: 'stone' };
}

/**
 * Turns whatever was stored into a valid save. Unknown or broken data starts a
 * new campaign; older versions are upgraded step by step.
 */
export function migrate(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return newSave();
  const data = raw as Partial<SaveData>;
  if (typeof data.version !== 'number' || data.version > SAVE_VERSION) return newSave();
  // Future migrations go here: if (data.version === 1) { ...; data.version = 2; }
  const base = newSave();
  return {
    version: SAVE_VERSION,
    coins: Number.isFinite(data.coins) ? Math.max(0, Math.floor(data.coins!)) : base.coins,
    levels: isRecord(data.levels) ? data.levels : base.levels,
    buildings: isRecord(data.buildings) ? data.buildings : base.buildings,
    era: data.era ?? base.era,
  };
}

function isRecord(value: unknown): value is Record<string, never> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function starsFor(result: LevelResult): Stars {
  if (!result.won) return 0;
  const ratio = result.baseHp / result.maxBaseHp;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.5) return 2;
  return 1;
}

/** Reward multiplier for a star count: 1★ = 100 %, 2★ = 125 %, 3★ = 150 %. */
function starFactor(stars: Stars): number {
  return stars === 0 ? 0 : 1 + 0.25 * (stars - 1);
}

export interface RecordedResult {
  stars: Stars;
  reward: number;
  firstWin: boolean;
  improvedStars: boolean;
}

/** Stores a finished level, pays out campaign coins and returns what happened. */
export function recordResult(save: SaveData, level: LevelDefinition, result: LevelResult): RecordedResult {
  const stars = starsFor(result);
  const before = save.levels[level.id] ?? { stars: 0, wins: 0 };
  let reward: number;
  if (!result.won) {
    reward = result.wavesCleared * LOSS_COINS_PER_WAVE;
  } else if (before.wins === 0) {
    reward = Math.round(level.reward * starFactor(stars));
  } else {
    // Replays pay a share, plus the difference if the star rating improved.
    const improvement = Math.max(0, starFactor(stars) - starFactor(before.stars));
    reward = Math.round(level.reward * (REPLAY_SHARE + improvement));
  }

  save.coins += reward;
  save.levels[level.id] = {
    stars: Math.max(before.stars, stars) as Stars,
    wins: before.wins + (result.won ? 1 : 0),
  };
  return { stars, reward, firstWin: result.won && before.wins === 0, improvedStars: stars > before.stars };
}

/** The first level is always open; every other one needs the previous one won. */
export function isLevelUnlocked(save: SaveData, levels: readonly LevelDefinition[], index: number): boolean {
  if (index === 0) return true;
  const previous = levels[index - 1];
  return !!previous && (save.levels[previous.id]?.wins ?? 0) > 0;
}

export function buildingLevel(save: SaveData, id: BuildingId): number {
  return save.buildings[id] ?? 0;
}

/** Cost of the next building level, or undefined when maxed. */
export function buildingUpgradeCost(save: SaveData, building: BuildingDefinition): number | undefined {
  return building.levels[buildingLevel(save, building.id)]?.cost;
}

export type BuildingUpgradeResult = { ok: true } | { ok: false; reason: 'maxLevel' | 'notEnoughCoins' };

export function upgradeBuilding(save: SaveData, building: BuildingDefinition): BuildingUpgradeResult {
  const cost = buildingUpgradeCost(save, building);
  if (cost === undefined) return { ok: false, reason: 'maxLevel' };
  if (save.coins < cost) return { ok: false, reason: 'notEnoughCoins' };
  save.coins -= cost;
  save.buildings[building.id] = buildingLevel(save, building.id) + 1;
  return { ok: true };
}

/** Effect value of a building at its current level (0 when not built). */
export function buildingValue(save: SaveData, building: BuildingDefinition): number {
  const level = buildingLevel(save, building.id);
  return level === 0 ? 0 : building.levels[level - 1]!.value;
}

export function modifiersFor(save: SaveData, buildings: Record<BuildingId, BuildingDefinition>): Modifiers {
  return {
    damage: 1 + buildingValue(save, buildings.smithy),
    bonusBaseHp: buildingValue(save, buildings.palisade),
    bonusStartCoins: buildingValue(save, buildings.market),
  };
}
