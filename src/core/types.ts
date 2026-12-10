import type { EraId } from '../config/eras';
import type { SfxName } from '../audio/sfx';
import type { Point } from './path';

export type EnemyTypeId =
  | 'tribesman'
  | 'wolf'
  | 'brute'
  | 'shieldbearer'
  | 'rats'
  | 'mammoth'
  | 'warrior'
  | 'chariot'
  | 'elephant'
  | 'footman'
  | 'horseman'
  | 'knight'
  | 'ram'
  | 'siegeTower'
  | 'musketeer'
  | 'pikeman'
  | 'cuirassier'
  | 'bombard'
  | 'infantry'
  | 'dragoon'
  | 'steamTank'
  | 'zeppelin'
  | 'assault'
  | 'jeep'
  | 'battleTank'
  | 'gunship'
  | 'android'
  | 'drone'
  | 'hoverTank'
  | 'mothership';
export type TowerTypeId =
  | 'slingshot'
  | 'spear'
  | 'fire'
  | 'archer'
  | 'catapult'
  | 'crossbow'
  | 'trebuchet'
  | 'musket'
  | 'cannon'
  | 'gatling'
  | 'howitzer'
  | 'sniper'
  | 'rocket'
  | 'laser'
  | 'railgun'
  | 'camp'
  | 'spearmen'
  | 'knights'
  | 'landsknechte'
  | 'riflemen'
  | 'commandos'
  | 'mechs';

/** How a projectile is drawn. */
export type ProjectileStyle = 'stone' | 'spear' | 'fire' | 'arrow' | 'boulder' | 'bolt' | 'ball' | 'shot' | 'rocket' | 'beam' | 'slug';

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
  /**
   * Barracks only: the soldiers it keeps on the path. `damage` and `cooldown`
   * are then per soldier, `range` limits where the rally point may be.
   */
  troops?: TroopLevel;
}

export interface TroopLevel {
  count: number;
  hp: number;
  /** Seconds until a fallen soldier returns. */
  respawn: number;
}

export interface TowerType {
  id: TowerTypeId;
  name: string;
  /** Era in which the tower becomes available. */
  era: EraId;
  damageType: DamageType;
  projectileSpeed: number;
  projectile: ProjectileStyle;
  sound: SfxName;
  color: number;
  /** Barracks only: what its soldiers are called and look like. */
  troop?: { name: string; color: number };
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
  /** Enemy health multiplier for this wave (endless runs); 1 if missing. */
  hpScale?: number;
}

export interface BuildSlot extends Point {
  id: string;
}

export interface LevelDefinition {
  id: string;
  name: string;
  /** Campaign coins for the first win (1 star); more stars pay more. */
  reward: number;
  era: EraId;
  path: Point[];
  slots: BuildSlot[];
  waves: WaveDefinition[];
  startCoins: number;
  baseHp: number;
  /** An endless run: after `waves` it keeps generating tougher ones. */
  endless?: boolean;
}

export type BuildingId = 'palisade' | 'smithy' | 'market' | 'barracks';

export interface BuildingLevel {
  cost: number;
  /** Era in which this level can be bought. */
  era: EraId;
  /** Effect at this level, meaning depends on the building. */
  value: number;
}

export interface BuildingDefinition {
  id: BuildingId;
  /** Name per era; later eras fall back to the latest earlier entry. */
  names: Partial<Record<EraId, string>> & { stone: string };
  /** Describes the effect of a value, e.g. "+5 Leben". */
  describe: (value: number) => string;
  levels: BuildingLevel[];
}

/**
 * Everything the bastion brings into a level: permanent bonuses from buildings
 * and research, and the abilities its era unlocks.
 */
export interface Modifiers {
  /** Multiplier on all tower and soldier damage. */
  damage: number;
  /** Extra multiplier per damage type. */
  typeDamage: Record<DamageType, number>;
  /** Multiplier on tower range. */
  range: number;
  bonusBaseHp: number;
  bonusStartCoins: number;
  /** Multiplier on soldier hit points. */
  troopHp: number;
  /** Extra multiplier on soldier damage. */
  troopDamage: number;
  /** Multiplier on ability damage, burn and stun duration. */
  abilityPower: number;
  /** Multiplier on ability cooldowns (below 1 = faster). */
  abilityCooldown: number;
  abilities: AbilityId[];
}

// --- Abilities ---------------------------------------------------------------

export type AbilityId = 'rockfall' | 'fireArrows' | 'portcullis' | 'powderKeg' | 'shrapnel' | 'artillery' | 'orbitalLaser';

/** An active ability the player aims at a point on the map. */
export interface AbilityDefinition {
  id: AbilityId;
  name: string;
  description: string;
  /** Era in which the ability becomes available. */
  era: EraId;
  /** Seconds between two uses. */
  cooldown: number;
  radius: number;
  /** Instant damage to every enemy in the radius. */
  damage: number;
  damageType: DamageType;
  /** Damage over time applied to every enemy hit. */
  burn?: { dps: number; duration: number };
  /** Seconds the enemies hit cannot move. */
  stun?: number;
}

// --- Research ----------------------------------------------------------------

export type ResearchId =
  | 'heavyStones'
  | 'flintTips'
  | 'pitch'
  | 'lookouts'
  | 'rockfallMastery'
  | 'counterweights'
  | 'bronzeTips'
  | 'oiledArrows'
  | 'drill'
  | 'fireArrowsMastery'
  | 'ironShot'
  | 'temperedSteel'
  | 'watchtowers'
  | 'chivalry'
  | 'portcullisMastery'
  | 'grapeshot'
  | 'rifling'
  | 'incendiaryShot'
  | 'pikeSquares'
  | 'powderMills'
  | 'steelShells'
  | 'precisionBarrels'
  | 'telegraph'
  | 'trenches'
  | 'timeFuzes'
  | 'shapedCharges'
  | 'scopes'
  | 'radar'
  | 'specialTraining'
  | 'airSupport'
  | 'plasmaCells'
  | 'gaussCoils'
  | 'targetingAi'
  | 'nanoArmor'
  | 'orbitalUplink';

/** One node of an era's research tree, bought with campaign coins. */
export interface ResearchDefinition {
  id: ResearchId;
  era: EraId;
  name: string;
  description: string;
  cost: number;
  /** Nodes that must be researched first. */
  requires: ResearchId[];
  /** Position in the tree: row 0 is the root row. */
  row: number;
  column: number;
  apply: (modifiers: Modifiers) => void;
}
