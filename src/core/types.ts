import type { Point } from './path';

export type EnemyTypeId = 'tribesman' | 'wolf' | 'brute' | 'shieldbearer' | 'rats' | 'mammoth';
export type TowerTypeId = 'slingshot' | 'spear' | 'fire';

/** Stich (pierce), Wucht (blunt), Feuer (fire). Later eras add explosive and energy. */
export type DamageType = 'pierce' | 'blunt' | 'fire';

export type TargetPriority = 'first' | 'last' | 'strongest' | 'nearest';

export interface EnemyType {
  id: EnemyTypeId;
  name: string;
  hp: number;
  /** Pixels per second. */
  speed: number;
  /** Coins awarded on kill. */
  reward: number;
  /** Base HP lost when it reaches the end of the path. */
  baseDamage: number;
  /** Damage multipliers per damage type; missing entries mean 1. */
  resist?: Partial<Record<DamageType, number>>;
  radius: number;
  color: number;
  boss?: boolean;
}

export interface TowerLevel {
  /** Build cost for level 1, upgrade cost for every level after that. */
  cost: number;
  damage: number;
  range: number;
  /** Seconds between shots. */
  cooldown: number;
  /** Radius of area damage around the impact; 0 or missing = single target. */
  splash?: number;
}

export interface TowerType {
  id: TowerTypeId;
  name: string;
  damageType: DamageType;
  projectileSpeed: number;
  color: number;
  /** At least one level; index 0 is the freshly built tower. */
  levels: TowerLevel[];
}

export interface SpawnGroup {
  enemy: EnemyTypeId;
  count: number;
  /** Seconds between two spawns of this group. */
  interval: number;
  /** Seconds after the wave start before the first spawn. */
  delay?: number;
}

export interface WaveDefinition {
  groups: SpawnGroup[];
}

export interface BuildSlot extends Point {
  id: string;
}

export interface LevelDefinition {
  id: string;
  name: string;
  /** Campaign coins for the first win (1 star); more stars pay more. */
  reward: number;
  path: Point[];
  slots: BuildSlot[];
  waves: WaveDefinition[];
  startCoins: number;
  baseHp: number;
}

export type BuildingId = 'palisade' | 'smithy' | 'market';

export interface BuildingLevel {
  cost: number;
  /** Effect at this level, meaning depends on the building. */
  value: number;
}

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  /** Describes the effect of a value, e.g. "+5 Leben". */
  describe: (value: number) => string;
  levels: BuildingLevel[];
}

/** Permanent bonuses from the base that apply inside every level. */
export interface Modifiers {
  /** Multiplier on all tower damage. */
  damage: number;
  bonusBaseHp: number;
  bonusStartCoins: number;
}
