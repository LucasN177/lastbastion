import type { Point } from './path';

export type EnemyTypeId = 'tribesman' | 'wolf' | 'brute';
export type TowerTypeId = 'slingshot' | 'spear';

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
  radius: number;
  color: number;
}

export interface TowerType {
  id: TowerTypeId;
  name: string;
  cost: number;
  damage: number;
  range: number;
  /** Seconds between shots. */
  cooldown: number;
  projectileSpeed: number;
  color: number;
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
  path: Point[];
  slots: BuildSlot[];
  waves: WaveDefinition[];
  startCoins: number;
  baseHp: number;
}
