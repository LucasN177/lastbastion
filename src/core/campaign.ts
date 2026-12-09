import { eraIndex, isEraId, nextEra, type EraDefinition, type EraId } from '../config/eras';
import { baseModifiers } from './game';
import type {
  AbilityDefinition,
  BuildingDefinition,
  BuildingId,
  BuildingLevel,
  LevelDefinition,
  Modifiers,
  ResearchDefinition,
  ResearchId,
} from './types';

/**
 * Campaign progress: everything that persists between levels. Pure logic; the
 * functions mutate the passed save object, persistence lives in `src/storage.ts`.
 */

export const SAVE_VERSION = 2;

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
  /** Completed research nodes. */
  research: ResearchId[];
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
  return { version: SAVE_VERSION, coins: 0, levels: {}, buildings: {}, era: 'stone', research: [] };
}

/**
 * Turns whatever was stored into a valid save. Unknown or broken data starts a
 * new campaign; older versions are upgraded step by step.
 */
export function migrate(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return newSave();
  const data = raw as Partial<SaveData>;
  if (typeof data.version !== 'number' || data.version > SAVE_VERSION) return newSave();
  // Version 1 had no research yet; the fallback below starts it empty.
  const base = newSave();
  return {
    version: SAVE_VERSION,
    coins: Number.isFinite(data.coins) ? Math.max(0, Math.floor(data.coins!)) : base.coins,
    levels: isRecord(data.levels) ? data.levels : base.levels,
    buildings: isRecord(data.buildings) ? data.buildings : base.buildings,
    era: isEraId(data.era) ? data.era : base.era,
    research: Array.isArray(data.research) ? data.research.filter((id) => typeof id === 'string') : base.research,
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

export function isLevelWon(save: SaveData, level: LevelDefinition): boolean {
  return (save.levels[level.id]?.wins ?? 0) > 0;
}

export function hasReachedEra(save: SaveData, era: EraId): boolean {
  return eraIndex(save.era) >= eraIndex(era);
}

/**
 * The first level is always open; every other one needs the previous one won
 * and the bastion to have reached the level's era.
 */
export function isLevelUnlocked(save: SaveData, levels: readonly LevelDefinition[], index: number): boolean {
  const level = levels[index];
  if (!level) return false;
  if (index === 0) return true;
  const previous = levels[index - 1]!;
  return isLevelWon(save, previous) && hasReachedEra(save, level.era);
}

export type EraAdvanceCheck =
  | { ok: true; era: EraDefinition }
  | { ok: false; reason: 'maxEra' | 'comingSoon'; era?: EraDefinition }
  | { ok: false; reason: 'levelsMissing' | 'notEnoughCoins'; era: EraDefinition };

/** Whether the bastion may advance to the next era: all levels of the current era won and enough coins. */
export function checkEraAdvance(save: SaveData, levels: readonly LevelDefinition[]): EraAdvanceCheck {
  const era = nextEra(save.era);
  if (!era) return { ok: false, reason: 'maxEra' };
  if (!levels.some((l) => l.era === era.id)) return { ok: false, reason: 'comingSoon', era };
  if (!levels.filter((l) => l.era === save.era).every((l) => isLevelWon(save, l))) return { ok: false, reason: 'levelsMissing', era };
  if (save.coins < era.advanceCost) return { ok: false, reason: 'notEnoughCoins', era };
  return { ok: true, era };
}

export function advanceEra(save: SaveData, levels: readonly LevelDefinition[]): EraAdvanceCheck {
  const check = checkEraAdvance(save, levels);
  if (check.ok) {
    save.coins -= check.era.advanceCost;
    save.era = check.era.id;
  }
  return check;
}

export function buildingLevel(save: SaveData, id: BuildingId): number {
  return save.buildings[id] ?? 0;
}

/** The next level to buy, or undefined when every level is bought. It may still need a later era. */
export function nextBuildingLevel(save: SaveData, building: BuildingDefinition): BuildingLevel | undefined {
  return building.levels[buildingLevel(save, building.id)];
}

/** Cost of the next building level, or undefined when maxed or locked behind a later era. */
export function buildingUpgradeCost(save: SaveData, building: BuildingDefinition): number | undefined {
  const next = nextBuildingLevel(save, building);
  return next && hasReachedEra(save, next.era) ? next.cost : undefined;
}

export type BuildingUpgradeResult = { ok: true } | { ok: false; reason: 'maxLevel' | 'eraLocked' | 'notEnoughCoins' };

export function upgradeBuilding(save: SaveData, building: BuildingDefinition): BuildingUpgradeResult {
  const next = nextBuildingLevel(save, building);
  if (!next) return { ok: false, reason: 'maxLevel' };
  if (!hasReachedEra(save, next.era)) return { ok: false, reason: 'eraLocked' };
  if (save.coins < next.cost) return { ok: false, reason: 'notEnoughCoins' };
  save.coins -= next.cost;
  save.buildings[building.id] = buildingLevel(save, building.id) + 1;
  return { ok: true };
}

/** Effect value of a building at its current level (0 when not built). */
export function buildingValue(save: SaveData, building: BuildingDefinition): number {
  const level = buildingLevel(save, building.id);
  return level === 0 ? 0 : building.levels[level - 1]!.value;
}

/** Troops can be recruited once the bastion has its first barracks building. */
export function troopsUnlocked(save: SaveData): boolean {
  return buildingLevel(save, 'barracks') > 0;
}

/**
 * Everything the bastion brings into a level: building bonuses, completed
 * research and the abilities of every era reached so far.
 */
export function modifiersFor(
  save: SaveData,
  buildings: Record<BuildingId, BuildingDefinition>,
  research: readonly ResearchDefinition[] = [],
  abilities: readonly AbilityDefinition[] = [],
): Modifiers {
  const modifiers = baseModifiers();
  modifiers.damage += buildingValue(save, buildings.smithy);
  modifiers.bonusBaseHp += buildingValue(save, buildings.palisade);
  modifiers.bonusStartCoins += buildingValue(save, buildings.market);
  modifiers.troopHp += buildingValue(save, buildings.barracks);
  for (const node of research) if (save.research.includes(node.id)) node.apply(modifiers);
  modifiers.abilities = abilities.filter((a) => hasReachedEra(save, a.era)).map((a) => a.id);
  return modifiers;
}

// --- Research ----------------------------------------------------------------

export type ResearchState = 'done' | 'available' | 'requires' | 'eraLocked';

export function researchState(save: SaveData, node: ResearchDefinition): ResearchState {
  if (save.research.includes(node.id)) return 'done';
  if (!hasReachedEra(save, node.era)) return 'eraLocked';
  if (!node.requires.every((id) => save.research.includes(id))) return 'requires';
  return 'available';
}

export type ResearchResult = { ok: true } | { ok: false; reason: Exclude<ResearchState, 'available'> | 'notEnoughCoins' };

export function buyResearch(save: SaveData, node: ResearchDefinition): ResearchResult {
  const state = researchState(save, node);
  if (state !== 'available') return { ok: false, reason: state };
  if (save.coins < node.cost) return { ok: false, reason: 'notEnoughCoins' };
  save.coins -= node.cost;
  save.research.push(node.id);
  return { ok: true };
}

/** The building's name in the given era: the entry of the latest era up to it. */
export function buildingName(building: BuildingDefinition, era: EraId): string {
  let best: { index: number; name: string } = { index: 0, name: building.names.stone };
  for (const [id, name] of Object.entries(building.names) as [EraId, string][]) {
    const index = eraIndex(id);
    if (index <= eraIndex(era) && index > best.index) best = { index, name };
  }
  return best.name;
}
