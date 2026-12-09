import { Path, type Point } from './path';
import type {
  AbilityDefinition,
  AbilityId,
  DamageType,
  EnemyType,
  EnemyTypeId,
  LevelDefinition,
  Modifiers,
  TargetPriority,
  TowerLevel,
  TowerType,
  TowerTypeId,
  WaveDefinition,
} from './types';
import { WaveSpawner } from './waves';
import { endlessWave } from './endless';
import { Pool } from './pool';

export const TICK = 1 / 60;

/** Share of all coins spent on a tower that selling it returns. */
export const SELL_REFUND = 0.7;

export const TARGET_PRIORITIES: readonly TargetPriority[] = ['first', 'last', 'strongest', 'nearest'];

/** Soldiers walk at this speed (px/s). */
export const SOLDIER_SPEED = 110;
/** Soldiers attack enemies within this distance of their rally point. */
export const ENGAGE_RADIUS = 75;
/** A rally point must be this close to the path to be accepted. */
export const RALLY_SNAP = 60;
/** Share of max hit points an idle soldier heals per second. */
const SOLDIER_REGEN = 0.15;
/** Formation offsets around the rally point. */
const FORMATION: readonly Point[] = [
  { x: 0, y: -14 },
  { x: -15, y: 12 },
  { x: 15, y: 12 },
];

/** Bosses are only stunned for this share of an ability's stun time. */
export const BOSS_STUN_SHARE = 0.4;

/** Melee damage per second an enemy deals to a soldier blocking it. */
export function enemyMeleeDps(type: EnemyType): number {
  return type.baseDamage * 6 + 3;
}

export interface Catalog {
  enemies: Record<EnemyTypeId, EnemyType>;
  towers: Record<TowerTypeId, TowerType>;
  abilities: Record<AbilityId, AbilityDefinition>;
}

export interface Enemy {
  id: number;
  type: EnemyType;
  hp: number;
  /** Wave (1-based) the enemy belongs to. */
  wave: number;
  distance: number;
  x: number;
  y: number;
  /** Seconds the enemy still cannot move. */
  stunLeft: number;
  /** Fire damage over time from an ability. */
  burn?: { dps: number; left: number };
  /** Id of the soldier holding this enemy in melee; blocked enemies stand still. */
  blockedBy?: number;
}

export interface Soldier {
  id: number;
  towerId: number;
  /** Position in the formation. */
  index: number;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  targetId?: number;
  cooldownLeft: number;
  /** Seconds until a fallen soldier returns; 0 while alive. */
  respawnLeft: number;
}

export interface Tower {
  id: number;
  slotId: string;
  type: TowerType;
  /** 0-based index into `type.levels`. */
  level: number;
  /** Coins spent on building and upgrading, basis for the sell refund. */
  invested: number;
  targeting: TargetPriority;
  x: number;
  y: number;
  cooldownLeft: number;
  /** Barracks only: where its soldiers stand. */
  rally?: Point;
}

export interface Projectile {
  id: number;
  towerType: TowerTypeId;
  damageType: DamageType;
  targetId: number;
  damage: number;
  splash: number;
  speed: number;
  x: number;
  y: number;
  /** Last known target position; splash shots still land there if the target dies. */
  tx: number;
  ty: number;
}

export type GameStatus = 'ready' | 'running' | 'won' | 'lost';

export type GameEvent =
  | { type: 'enemySpawned'; enemy: Enemy }
  | { type: 'enemyKilled'; enemy: Enemy; reward: number }
  | { type: 'enemyHit'; enemy: Enemy; damage: number; multiplier: number; damageType: DamageType }
  | { type: 'impact'; x: number; y: number; splash: number; damageType: DamageType }
  | { type: 'baseHit'; enemy: Enemy; damage: number }
  | { type: 'towerFired'; tower: Tower; projectile: Projectile }
  | { type: 'towerBuilt'; tower: Tower }
  | { type: 'towerUpgraded'; tower: Tower }
  | { type: 'towerSold'; tower: Tower; refund: number }
  | { type: 'soldierSpawned'; soldier: Soldier }
  | { type: 'soldierDied'; soldier: Soldier }
  | { type: 'rallyMoved'; tower: Tower }
  | { type: 'abilityUsed'; ability: AbilityDefinition; x: number; y: number }
  | { type: 'waveStarted'; wave: number }
  | { type: 'waveCleared'; wave: number; bonus: number }
  | { type: 'won' }
  | { type: 'lost' };

type Failure<R extends string> = { ok: false; reason: R };
export type BuildResult = { ok: true; tower: Tower } | Failure<'occupied' | 'unknownSlot' | 'notEnoughCoins' | 'gameOver'>;
export type RallyResult = { ok: true; point: Point } | Failure<'noTower' | 'notBarracks' | 'offPath' | 'outOfRange'>;
export type AbilityResult = { ok: true } | Failure<'unavailable' | 'cooldown' | 'notRunning'>;
export type UpgradeResult = { ok: true; tower: Tower } | Failure<'noTower' | 'maxLevel' | 'notEnoughCoins' | 'gameOver'>;

/** Coins awarded for clearing wave number `wave` (1-based). */
export function waveBonus(wave: number): number {
  return 15 + 5 * wave;
}

export function towerStats(tower: Tower): TowerLevel {
  return tower.type.levels[tower.level]!;
}

export function buildCost(type: TowerType): number {
  return type.levels[0]!.cost;
}

/** Cost of the next upgrade, or undefined at max level. */
export function upgradeCost(tower: Tower): number | undefined {
  return tower.type.levels[tower.level + 1]?.cost;
}

export function sellValue(tower: Tower): number {
  return Math.floor(tower.invested * SELL_REFUND);
}

/** A fresh, mutable set of neutral modifiers. */
export function baseModifiers(): Modifiers {
  return {
    damage: 1,
    typeDamage: { pierce: 1, blunt: 1, fire: 1 },
    range: 1,
    bonusBaseHp: 0,
    bonusStartCoins: 0,
    troopHp: 1,
    troopDamage: 1,
    abilityPower: 1,
    abilityCooldown: 1,
    abilities: [],
  };
}

export const NO_MODIFIERS: Readonly<Modifiers> = baseModifiers();

/** An ability's values after research bonuses. */
export function abilityStats(ability: AbilityDefinition, modifiers: Modifiers): AbilityDefinition {
  const power = modifiers.abilityPower;
  return {
    ...ability,
    cooldown: Math.round(ability.cooldown * modifiers.abilityCooldown),
    damage: Math.round(ability.damage * power),
    ...(ability.burn ? { burn: { dps: Math.round(ability.burn.dps * power), duration: ability.burn.duration } } : {}),
    ...(ability.stun ? { stun: Math.round(ability.stun * power * 10) / 10 } : {}),
  };
}

export function isBarracks(type: TowerType): boolean {
  return type.levels[0]!.troops !== undefined;
}

export function damageMultiplier(enemy: EnemyType, damageType: DamageType): number {
  return enemy.resist?.[damageType] ?? 1;
}

/**
 * A level in progress, taken between waves when no enemy is on the map.
 * Resuming restores exactly this state, so a run can continue after the app
 * was closed.
 */
export interface RunSnapshot {
  levelId: string;
  /** Waves started (and finished) so far. */
  wave: number;
  coins: number;
  baseHp: number;
  towers: {
    slotId: string;
    type: TowerTypeId;
    level: number;
    invested: number;
    targeting: TargetPriority;
    rally?: Point;
  }[];
  abilityCooldowns: Partial<Record<AbilityId, number>>;
}

/**
 * The complete simulation of one level. Pure logic, no rendering: the scene
 * calls `update` with fixed ticks and renders the resulting state and events.
 */
export class Game {
  readonly path: Path;
  coins: number;
  baseHp: number;
  status: GameStatus = 'ready';
  /** Number of waves started so far. */
  wave = 0;

  readonly enemies: Enemy[] = [];
  readonly towers: Tower[] = [];
  readonly projectiles: Projectile[] = [];
  readonly soldiers: Soldier[] = [];

  /** Seconds until each available ability can be used again. */
  readonly abilityCooldowns: Partial<Record<AbilityId, number>> = {};

  private spawners: { wave: number; spawner: WaveSpawner; remaining: number; types: Map<EnemyTypeId, EnemyType> }[] = [];
  private nextId = 1;
  private events: GameEvent[] = [];
  /** Projectiles are short-lived and numerous: reuse them instead of leaving garbage. */
  private readonly projectilePool = new Pool<Projectile>(() => ({
    id: 0,
    towerType: 'slingshot',
    damageType: 'blunt',
    targetId: 0,
    damage: 0,
    splash: 0,
    speed: 0,
    x: 0,
    y: 0,
    tx: 0,
    ty: 0,
  }));

  readonly maxBaseHp: number;

  constructor(
    readonly level: LevelDefinition,
    readonly catalog: Catalog,
    readonly modifiers: Modifiers = NO_MODIFIERS,
  ) {
    this.path = new Path(level.path);
    this.coins = level.startCoins + modifiers.bonusStartCoins;
    this.maxBaseHp = level.baseHp + modifiers.bonusBaseHp;
    this.baseHp = this.maxBaseHp;
    for (const id of modifiers.abilities) this.abilityCooldowns[id] = 0;
  }

  /** True between waves: nothing on the map, nothing left to spawn, not over. */
  get isCalm(): boolean {
    return !this.isOver && this.enemies.length === 0 && this.spawners.every((s) => s.spawner.done);
  }

  /** The state to resume from, or undefined while a wave is under way. */
  snapshot(): RunSnapshot | undefined {
    if (!this.isCalm) return undefined;
    return {
      levelId: this.level.id,
      wave: this.wave,
      coins: this.coins,
      baseHp: this.baseHp,
      towers: this.towers.map((t) => ({
        slotId: t.slotId,
        type: t.type.id,
        level: t.level,
        invested: t.invested,
        targeting: t.targeting,
        ...(t.rally ? { rally: { x: t.rally.x, y: t.rally.y } } : {}),
      })),
      abilityCooldowns: { ...this.abilityCooldowns },
    };
  }

  /** Rebuilds a level from a snapshot. Unknown slots or towers are skipped. */
  static restore(level: LevelDefinition, catalog: Catalog, modifiers: Modifiers, snapshot: RunSnapshot): Game {
    const game = new Game(level, catalog, modifiers);
    game.coins = snapshot.coins;
    game.baseHp = Math.min(snapshot.baseHp, game.maxBaseHp);
    game.wave = Math.min(snapshot.wave, game.totalWaves);
    game.status = game.wave > 0 ? 'running' : 'ready';
    for (const saved of snapshot.towers) {
      const slot = level.slots.find((s) => s.id === saved.slotId);
      const type = catalog.towers[saved.type];
      if (!slot || !type || game.towerAt(slot.id)) continue;
      const tower: Tower = {
        id: game.nextId++,
        slotId: slot.id,
        type,
        level: Math.min(saved.level, type.levels.length - 1),
        invested: saved.invested,
        targeting: saved.targeting,
        x: slot.x,
        y: slot.y,
        cooldownLeft: 0,
      };
      game.towers.push(tower);
      if (isBarracks(type)) {
        tower.rally = saved.rally ? game.path.nearestPoint(saved.rally) : game.path.nearestPoint(slot);
        game.syncSoldiers(tower);
        // Soldiers stand at their posts right away.
        for (const soldier of game.soldiersOf(tower)) Object.assign(soldier, game.home(tower, soldier));
      }
    }
    for (const id of modifiers.abilities) game.abilityCooldowns[id] = snapshot.abilityCooldowns[id] ?? 0;
    game.events = [];
    return game;
  }

  /** Damage per shot (or per soldier blow) including base and research bonuses. */
  towerDamage(tower: Tower): number {
    const m = this.modifiers;
    const troops = isBarracks(tower.type) ? m.troopDamage : 1;
    return Math.round(towerStats(tower).damage * m.damage * m.typeDamage[tower.type.damageType] * troops * 10) / 10;
  }

  /** Range including research bonuses. */
  towerRange(tower: Tower): number {
    return this.rangeOf(towerStats(tower).range);
  }

  rangeOf(baseRange: number): number {
    return Math.round(baseRange * this.modifiers.range);
  }

  /** The abilities of this level with their researched values. */
  get abilities(): AbilityDefinition[] {
    return this.modifiers.abilities.map((id) => abilityStats(this.catalog.abilities[id], this.modifiers));
  }

  /** Drops an ability on a point of the map. */
  useAbility(id: AbilityId, point: Point): AbilityResult {
    const left = this.abilityCooldowns[id];
    if (left === undefined) return { ok: false, reason: 'unavailable' };
    if (this.status !== 'running') return { ok: false, reason: 'notRunning' };
    if (left > 0) return { ok: false, reason: 'cooldown' };
    const ability = abilityStats(this.catalog.abilities[id], this.modifiers);
    this.abilityCooldowns[id] = ability.cooldown;
    this.events.push({ type: 'abilityUsed', ability, x: point.x, y: point.y });
    for (const enemy of [...this.enemies]) {
      if (distance(enemy, point) > ability.radius + enemy.type.radius) continue;
      if (ability.stun) enemy.stunLeft = Math.max(enemy.stunLeft, ability.stun * (enemy.type.boss ? BOSS_STUN_SHARE : 1));
      if (ability.burn) enemy.burn = { dps: ability.burn.dps, left: ability.burn.duration };
      this.hit(enemy, ability.damage, ability.damageType);
    }
    return { ok: true };
  }

  /** Infinity for an endless run. */
  get totalWaves(): number {
    return this.level.endless ? Infinity : this.level.waves.length;
  }

  /** The definition of wave `wave` (1-based), generated for endless runs. */
  waveAt(wave: number): WaveDefinition | undefined {
    if (this.level.endless) return wave >= 1 ? endlessWave(this.level.waves, wave, (id) => Boolean(this.catalog.enemies[id].boss)) : undefined;
    return this.level.waves[wave - 1];
  }

  get isOver(): boolean {
    return this.status === 'won' || this.status === 'lost';
  }

  /** A new wave may start once the previous one has fully spawned. */
  get canStartWave(): boolean {
    return !this.isOver && this.wave < this.totalWaves && this.spawners.every((s) => s.spawner.done);
  }

  towerAt(slotId: string): Tower | undefined {
    return this.towers.find((t) => t.slotId === slotId);
  }

  build(slotId: string, towerId: TowerTypeId): BuildResult {
    if (this.isOver) return { ok: false, reason: 'gameOver' };
    const slot = this.level.slots.find((s) => s.id === slotId);
    if (!slot) return { ok: false, reason: 'unknownSlot' };
    if (this.towerAt(slotId)) return { ok: false, reason: 'occupied' };
    const type = this.catalog.towers[towerId];
    const cost = buildCost(type);
    if (this.coins < cost) return { ok: false, reason: 'notEnoughCoins' };

    this.coins -= cost;
    const tower: Tower = {
      id: this.nextId++,
      slotId,
      type,
      level: 0,
      invested: cost,
      targeting: 'first',
      x: slot.x,
      y: slot.y,
      cooldownLeft: 0,
    };
    this.towers.push(tower);
    if (isBarracks(type)) {
      tower.rally = this.path.nearestPoint(slot);
      this.syncSoldiers(tower);
    }
    this.events.push({ type: 'towerBuilt', tower });
    return { ok: true, tower };
  }

  upgrade(slotId: string): UpgradeResult {
    if (this.isOver) return { ok: false, reason: 'gameOver' };
    const tower = this.towerAt(slotId);
    if (!tower) return { ok: false, reason: 'noTower' };
    const cost = upgradeCost(tower);
    if (cost === undefined) return { ok: false, reason: 'maxLevel' };
    if (this.coins < cost) return { ok: false, reason: 'notEnoughCoins' };

    this.coins -= cost;
    tower.invested += cost;
    tower.level++;
    if (isBarracks(tower.type)) this.syncSoldiers(tower);
    this.events.push({ type: 'towerUpgraded', tower });
    return { ok: true, tower };
  }

  /** Removes the tower and refunds part of what was spent on it. Returns the refund. */
  sell(slotId: string): number | undefined {
    if (this.isOver) return undefined;
    const tower = this.towerAt(slotId);
    if (!tower) return undefined;
    const refund = sellValue(tower);
    this.coins += refund;
    this.towers.splice(this.towers.indexOf(tower), 1);
    for (const soldier of this.soldiersOf(tower)) this.removeSoldier(soldier);
    this.events.push({ type: 'towerSold', tower, refund });
    return refund;
  }

  setTargeting(slotId: string, priority: TargetPriority): void {
    const tower = this.towerAt(slotId);
    if (tower) tower.targeting = priority;
  }

  /**
   * Moves a barracks' rally point. The point snaps onto the path and must stay
   * within the barracks' range.
   */
  setRally(slotId: string, point: Point): RallyResult {
    const tower = this.towerAt(slotId);
    if (!tower) return { ok: false, reason: 'noTower' };
    if (!isBarracks(tower.type)) return { ok: false, reason: 'notBarracks' };
    if (this.path.distanceTo(point) > RALLY_SNAP) return { ok: false, reason: 'offPath' };
    const snapped = this.path.nearestPoint(point);
    if (distance(tower, snapped) > towerStats(tower).range) return { ok: false, reason: 'outOfRange' };
    tower.rally = snapped;
    for (const soldier of this.soldiersOf(tower)) this.disengage(soldier);
    this.events.push({ type: 'rallyMoved', tower });
    return { ok: true, point: snapped };
  }

  soldiersOf(tower: Tower): Soldier[] {
    return this.soldiers.filter((s) => s.towerId === tower.id);
  }

  /** Soldier hit points including base bonuses. */
  soldierHp(tower: Tower): number {
    return Math.round(towerStats(tower).troops!.hp * this.modifiers.troopHp);
  }

  startNextWave(): boolean {
    if (!this.canStartWave) return false;
    const definition = this.waveAt(this.wave + 1)!;
    this.wave++;
    const spawner = new WaveSpawner(definition);
    // Stronger enemies get their own copy of the type, so `type.hp` stays their full health.
    const types = new Map<EnemyTypeId, EnemyType>();
    const scale = definition.hpScale ?? 1;
    for (const group of definition.groups) {
      const base = this.catalog.enemies[group.enemy];
      types.set(group.enemy, scale === 1 ? base : { ...base, hp: Math.round(base.hp * scale) });
    }
    this.spawners.push({ wave: this.wave, spawner, remaining: spawner.total, types });
    this.status = 'running';
    this.events.push({ type: 'waveStarted', wave: this.wave });
    return true;
  }

  /** Advances the simulation by `dt` seconds and returns what happened. */
  update(dt: number = TICK): GameEvent[] {
    if (this.status === 'running') {
      this.spawnEnemies(dt);
      this.tickAbilities(dt);
      this.updateSoldiers(dt);
      this.moveEnemies(dt);
      this.fireTowers(dt);
      this.moveProjectiles(dt);
      this.checkOutcome();
    } else if (this.status === 'ready') {
      // Soldiers already march to their rally points before the first wave.
      this.updateSoldiers(dt);
    }
    const events = this.events;
    this.events = [];
    return events;
  }

  private spawnEnemies(dt: number): void {
    for (const entry of this.spawners) {
      for (const typeId of entry.spawner.update(dt)) {
        const type = entry.types.get(typeId) ?? this.catalog.enemies[typeId];
        const start = this.path.positionAt(0);
        const enemy: Enemy = { id: this.nextId++, type, hp: type.hp, distance: 0, ...start, wave: entry.wave, stunLeft: 0 };
        this.enemies.push(enemy);
        this.events.push({ type: 'enemySpawned', enemy });
      }
    }
  }

  private moveEnemies(dt: number): void {
    this.forEachEnemy((enemy) => {
      if (enemy.stunLeft > 0) {
        enemy.stunLeft = Math.max(0, enemy.stunLeft - dt);
        return;
      }
      if (enemy.blockedBy !== undefined) return;
      enemy.distance += enemy.type.speed * dt;
      this.path.placeAt(enemy.distance, enemy);
      if (enemy.distance >= this.path.length) {
        this.baseHp = Math.max(0, this.baseHp - enemy.type.baseDamage);
        this.events.push({ type: 'baseHit', enemy, damage: enemy.type.baseDamage });
        this.removeEnemy(enemy);
      }
    });
  }

  private fireTowers(dt: number): void {
    for (const tower of this.towers) {
      if (isBarracks(tower.type)) continue;
      tower.cooldownLeft = Math.max(0, tower.cooldownLeft - dt);
      if (tower.cooldownLeft > 0) continue;
      const stats = towerStats(tower);
      const target = this.findTarget(tower, this.towerRange(tower));
      if (!target) continue;
      tower.cooldownLeft = stats.cooldown;
      const projectile = this.projectilePool.acquire();
      projectile.id = this.nextId++;
      projectile.towerType = tower.type.id;
      projectile.damageType = tower.type.damageType;
      projectile.targetId = target.id;
      projectile.damage = this.towerDamage(tower);
      projectile.splash = stats.splash ?? 0;
      projectile.speed = tower.type.projectileSpeed;
      projectile.x = tower.x;
      projectile.y = tower.y;
      projectile.tx = target.x;
      projectile.ty = target.y;
      this.projectiles.push(projectile);
      this.events.push({ type: 'towerFired', tower, projectile });
    }
  }

  private findTarget(tower: Tower, range: number): Enemy | undefined {
    // One pass, no temporary arrays: this runs for every idle tower on every tick.
    let best: Enemy | undefined;
    let bestScore = -Infinity;
    for (const e of this.enemies) {
      const d = distance(tower, e);
      if (d > range) continue;
      let score: number;
      switch (tower.targeting) {
        case 'first':
          score = e.distance;
          break;
        case 'last':
          score = -e.distance;
          break;
        case 'strongest':
          // Ties go to the enemy furthest along.
          score = e.hp * 1e6 + e.distance;
          break;
        case 'nearest':
          score = -d;
          break;
      }
      if (score > bestScore) {
        best = e;
        bestScore = score;
      }
    }
    return best;
  }

  private moveProjectiles(dt: number): void {
    for (let i = 0; i < this.projectiles.length; ) {
      const projectile = this.projectiles[i]!;
      if (this.moveProjectile(projectile, dt)) i++;
    }
  }

  /** Moves one projectile; returns false if it is gone (hit or fizzled). */
  private moveProjectile(projectile: Projectile, dt: number): boolean {
    const target = this.findEnemy(projectile.targetId);
    if (target) {
      projectile.tx = target.x;
      projectile.ty = target.y;
    } else if (projectile.splash === 0) {
      // Single-target shots fizzle when their target is gone.
      this.removeProjectile(projectile);
      return false;
    }
    const step = projectile.speed * dt;
    const remaining = Math.hypot(projectile.tx - projectile.x, projectile.ty - projectile.y);
    const hitRadius = target ? target.type.radius : 0;
    if (remaining <= step + hitRadius) {
      this.impact(projectile, target);
      this.removeProjectile(projectile);
      return false;
    }
    projectile.x += ((projectile.tx - projectile.x) / remaining) * step;
    projectile.y += ((projectile.ty - projectile.y) / remaining) * step;
    return true;
  }

  private findEnemy(id: number): Enemy | undefined {
    for (const e of this.enemies) if (e.id === id) return e;
    return undefined;
  }

  /**
   * Calls `visit` for every enemy in order without copying the list, even if
   * `visit` removes the enemy it was given.
   */
  private forEachEnemy(visit: (enemy: Enemy) => void): void {
    for (let i = 0; i < this.enemies.length; ) {
      const enemy = this.enemies[i]!;
      visit(enemy);
      if (this.enemies[i] === enemy) i++;
    }
  }

  private impact(projectile: Projectile, target: Enemy | undefined): void {
    const { tx: x, ty: y, splash, damageType, damage } = projectile;
    this.events.push({ type: 'impact', x, y, splash, damageType });
    if (splash > 0) {
      this.forEachEnemy((enemy) => {
        if (Math.hypot(enemy.x - x, enemy.y - y) <= splash + enemy.type.radius) this.hit(enemy, damage, damageType);
      });
    } else if (target) {
      this.hit(target, damage, damageType);
    }
  }

  /** Ability cooldowns and burning enemies. */
  private tickAbilities(dt: number): void {
    for (const id of Object.keys(this.abilityCooldowns) as AbilityId[]) {
      this.abilityCooldowns[id] = Math.max(0, this.abilityCooldowns[id]! - dt);
    }
    this.forEachEnemy((enemy) => {
      if (!enemy.burn) return;
      enemy.burn.left -= dt;
      const dps = enemy.burn.dps;
      if (enemy.burn.left <= 0) enemy.burn = undefined;
      this.hit(enemy, dps * dt, 'fire', false);
    });
  }

  private hit(enemy: Enemy, baseDamage: number, damageType: DamageType, report = true): void {
    const multiplier = damageMultiplier(enemy.type, damageType);
    const damage = baseDamage * multiplier;
    enemy.hp -= damage;
    if (report) this.events.push({ type: 'enemyHit', enemy, damage, multiplier, damageType });
    if (enemy.hp <= 0) {
      this.coins += enemy.type.reward;
      this.events.push({ type: 'enemyKilled', enemy, reward: enemy.type.reward });
      this.removeEnemy(enemy);
    }
  }

  private removeProjectile(projectile: Projectile): void {
    const index = this.projectiles.indexOf(projectile);
    if (index < 0) return;
    this.projectiles.splice(index, 1);
    this.projectilePool.release(projectile);
  }

  private removeEnemy(enemy: Enemy): void {
    const index = this.enemies.indexOf(enemy);
    if (index < 0) return;
    this.enemies.splice(index, 1);
    for (const soldier of this.soldiers) if (soldier.targetId === enemy.id) soldier.targetId = undefined;
    const entry = this.spawners.find((s) => s.wave === enemy.wave);
    if (!entry) return;
    entry.remaining--;
    if (entry.remaining === 0 && entry.spawner.done && this.baseHp > 0) {
      const bonus = waveBonus(entry.wave);
      this.coins += bonus;
      this.events.push({ type: 'waveCleared', wave: entry.wave, bonus });
    }
  }

  // --- Troops ---------------------------------------------------------------

  /** Creates missing soldiers and applies the current level's hit points. */
  private syncSoldiers(tower: Tower): void {
    const troops = towerStats(tower).troops!;
    const maxHp = this.soldierHp(tower);
    const existing = this.soldiersOf(tower);
    for (const soldier of existing) {
      // Upgrades heal by the gained amount.
      soldier.hp += maxHp - soldier.maxHp;
      soldier.maxHp = maxHp;
    }
    for (let index = existing.length; index < troops.count; index++) {
      const soldier: Soldier = { id: this.nextId++, towerId: tower.id, index, hp: maxHp, maxHp, x: tower.x, y: tower.y, cooldownLeft: 0, respawnLeft: 0 };
      this.soldiers.push(soldier);
      this.events.push({ type: 'soldierSpawned', soldier });
    }
  }

  private home(tower: Tower, soldier: Soldier): Point {
    const offset = FORMATION[soldier.index % FORMATION.length]!;
    return { x: tower.rally!.x + offset.x, y: tower.rally!.y + offset.y };
  }

  private updateSoldiers(dt: number): void {
    for (const soldier of this.soldiers) {
      const tower = this.towers.find((t) => t.id === soldier.towerId)!;
      if (soldier.respawnLeft > 0) {
        soldier.respawnLeft = Math.max(0, soldier.respawnLeft - dt);
        if (soldier.respawnLeft === 0) {
          Object.assign(soldier, { hp: soldier.maxHp, x: tower.x, y: tower.y, cooldownLeft: 0 });
          this.events.push({ type: 'soldierSpawned', soldier });
        }
        continue;
      }

      let target = this.enemies.find((e) => e.id === soldier.targetId);
      if (target && distance(target, tower.rally!) > ENGAGE_RADIUS + 30) {
        this.disengage(soldier);
        target = undefined;
      }
      target ??= this.chooseTarget(tower);
      soldier.targetId = target?.id;

      if (!target) {
        const home = this.home(tower, soldier);
        if (moveToward(soldier, home, SOLDIER_SPEED * dt)) soldier.hp = Math.min(soldier.maxHp, soldier.hp + soldier.maxHp * SOLDIER_REGEN * dt);
        continue;
      }
      const contact = target.type.radius + 10;
      if (distance(soldier, target) > contact) {
        moveToward(soldier, target, SOLDIER_SPEED * dt, contact);
        continue;
      }
      target.blockedBy ??= soldier.id;
      soldier.cooldownLeft -= dt;
      if (soldier.cooldownLeft <= 0) {
        soldier.cooldownLeft = towerStats(tower).cooldown;
        this.hit(target, this.towerDamage(tower), tower.type.damageType);
      }
    }

    // Blocked enemies fight back against the soldier holding them.
    for (const enemy of this.enemies) {
      if (enemy.blockedBy === undefined) continue;
      const soldier = this.soldiers.find((s) => s.id === enemy.blockedBy);
      if (!soldier || soldier.respawnLeft > 0 || soldier.targetId !== enemy.id) {
        enemy.blockedBy = undefined;
        continue;
      }
      soldier.hp -= enemyMeleeDps(enemy.type) * dt;
      if (soldier.hp <= 0) {
        const tower = this.towers.find((t) => t.id === soldier.towerId)!;
        this.disengage(soldier);
        soldier.hp = 0;
        soldier.respawnLeft = towerStats(tower).troops!.respawn;
        this.events.push({ type: 'soldierDied', soldier });
      }
    }
  }

  /** Prefers enemies nobody holds yet, then the one furthest along. */
  private chooseTarget(tower: Tower): Enemy | undefined {
    let best: Enemy | undefined;
    for (const enemy of this.enemies) {
      if (distance(enemy, tower.rally!) > ENGAGE_RADIUS) continue;
      if (!best) {
        best = enemy;
        continue;
      }
      const free = enemy.blockedBy === undefined;
      const bestFree = best.blockedBy === undefined;
      if ((free && !bestFree) || (free === bestFree && enemy.distance > best.distance)) best = enemy;
    }
    return best;
  }

  private disengage(soldier: Soldier): void {
    for (const enemy of this.enemies) if (enemy.blockedBy === soldier.id) enemy.blockedBy = undefined;
    soldier.targetId = undefined;
  }

  private removeSoldier(soldier: Soldier): void {
    this.disengage(soldier);
    this.soldiers.splice(this.soldiers.indexOf(soldier), 1);
  }

  private checkOutcome(): void {
    if (this.baseHp <= 0) {
      this.status = 'lost';
      this.events.push({ type: 'lost' });
    } else if (this.wave === this.totalWaves && this.enemies.length === 0 && this.spawners.every((s) => s.spawner.done)) {
      this.status = 'won';
      this.events.push({ type: 'won' });
    }
  }
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Moves `mover` towards `goal`, stopping `stopAt` short of it. Returns true once there. */
function moveToward(mover: Point, goal: Point, step: number, stopAt = 0): boolean {
  const gap = distance(mover, goal) - stopAt;
  if (gap <= 0.5) return true;
  const move = Math.min(step, gap);
  const d = distance(mover, goal);
  mover.x += ((goal.x - mover.x) / d) * move;
  mover.y += ((goal.y - mover.y) / d) * move;
  return move === gap;
}
