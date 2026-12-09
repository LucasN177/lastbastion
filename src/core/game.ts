import { Path, type Point } from './path';
import type {
  DamageType,
  EnemyType,
  EnemyTypeId,
  LevelDefinition,
  Modifiers,
  TargetPriority,
  TowerLevel,
  TowerType,
  TowerTypeId,
} from './types';
import { WaveSpawner } from './waves';

export const TICK = 1 / 60;

/** Share of all coins spent on a tower that selling it returns. */
export const SELL_REFUND = 0.7;

export const TARGET_PRIORITIES: readonly TargetPriority[] = ['first', 'last', 'strongest', 'nearest'];

export interface Catalog {
  enemies: Record<EnemyTypeId, EnemyType>;
  towers: Record<TowerTypeId, TowerType>;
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
  | { type: 'waveStarted'; wave: number }
  | { type: 'waveCleared'; wave: number; bonus: number }
  | { type: 'won' }
  | { type: 'lost' };

type Failure<R extends string> = { ok: false; reason: R };
export type BuildResult = { ok: true; tower: Tower } | Failure<'occupied' | 'unknownSlot' | 'notEnoughCoins' | 'gameOver'>;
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

export const NO_MODIFIERS: Modifiers = { damage: 1, bonusBaseHp: 0, bonusStartCoins: 0 };

export function damageMultiplier(enemy: EnemyType, damageType: DamageType): number {
  return enemy.resist?.[damageType] ?? 1;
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

  private spawners: { wave: number; spawner: WaveSpawner; remaining: number }[] = [];
  private nextId = 1;
  private events: GameEvent[] = [];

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
  }

  /** Damage per shot including base bonuses. */
  towerDamage(tower: Tower): number {
    return Math.round(towerStats(tower).damage * this.modifiers.damage * 10) / 10;
  }

  get totalWaves(): number {
    return this.level.waves.length;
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
    this.events.push({ type: 'towerSold', tower, refund });
    return refund;
  }

  setTargeting(slotId: string, priority: TargetPriority): void {
    const tower = this.towerAt(slotId);
    if (tower) tower.targeting = priority;
  }

  startNextWave(): boolean {
    if (!this.canStartWave) return false;
    const definition = this.level.waves[this.wave]!;
    this.wave++;
    const spawner = new WaveSpawner(definition);
    this.spawners.push({ wave: this.wave, spawner, remaining: spawner.total });
    this.status = 'running';
    this.events.push({ type: 'waveStarted', wave: this.wave });
    return true;
  }

  /** Advances the simulation by `dt` seconds and returns what happened. */
  update(dt: number = TICK): GameEvent[] {
    if (this.status === 'running') {
      this.spawnEnemies(dt);
      this.moveEnemies(dt);
      this.fireTowers(dt);
      this.moveProjectiles(dt);
      this.checkOutcome();
    }
    const events = this.events;
    this.events = [];
    return events;
  }

  private spawnEnemies(dt: number): void {
    for (const entry of this.spawners) {
      for (const typeId of entry.spawner.update(dt)) {
        const type = this.catalog.enemies[typeId];
        const start = this.path.positionAt(0);
        const enemy: Enemy = { id: this.nextId++, type, hp: type.hp, distance: 0, ...start, wave: entry.wave };
        this.enemies.push(enemy);
        this.events.push({ type: 'enemySpawned', enemy });
      }
    }
  }

  private moveEnemies(dt: number): void {
    for (const enemy of [...this.enemies]) {
      enemy.distance += enemy.type.speed * dt;
      Object.assign(enemy, this.path.positionAt(enemy.distance));
      if (enemy.distance >= this.path.length) {
        this.baseHp = Math.max(0, this.baseHp - enemy.type.baseDamage);
        this.events.push({ type: 'baseHit', enemy, damage: enemy.type.baseDamage });
        this.removeEnemy(enemy);
      }
    }
  }

  private fireTowers(dt: number): void {
    for (const tower of this.towers) {
      tower.cooldownLeft = Math.max(0, tower.cooldownLeft - dt);
      if (tower.cooldownLeft > 0) continue;
      const stats = towerStats(tower);
      const target = this.findTarget(tower, stats.range);
      if (!target) continue;
      tower.cooldownLeft = stats.cooldown;
      const projectile: Projectile = {
        id: this.nextId++,
        towerType: tower.type.id,
        damageType: tower.type.damageType,
        targetId: target.id,
        damage: this.towerDamage(tower),
        splash: stats.splash ?? 0,
        speed: tower.type.projectileSpeed,
        x: tower.x,
        y: tower.y,
        tx: target.x,
        ty: target.y,
      };
      this.projectiles.push(projectile);
      this.events.push({ type: 'towerFired', tower, projectile });
    }
  }

  private findTarget(tower: Tower, range: number): Enemy | undefined {
    const inRange = this.enemies.filter((e) => distance(tower, e) <= range);
    if (inRange.length === 0) return undefined;
    const score = (e: Enemy): number => {
      switch (tower.targeting) {
        case 'first':
          return e.distance;
        case 'last':
          return -e.distance;
        case 'strongest':
          // Ties go to the enemy furthest along.
          return e.hp * 1e6 + e.distance;
        case 'nearest':
          return -distance(tower, e);
      }
    };
    return inRange.reduce((best, e) => (score(e) > score(best) ? e : best));
  }

  private moveProjectiles(dt: number): void {
    for (const projectile of [...this.projectiles]) {
      const target = this.enemies.find((e) => e.id === projectile.targetId);
      if (target) {
        projectile.tx = target.x;
        projectile.ty = target.y;
      } else if (projectile.splash === 0) {
        // Single-target shots fizzle when their target is gone.
        this.removeProjectile(projectile);
        continue;
      }
      const step = projectile.speed * dt;
      const remaining = Math.hypot(projectile.tx - projectile.x, projectile.ty - projectile.y);
      const hitRadius = target ? target.type.radius : 0;
      if (remaining <= step + hitRadius) {
        this.removeProjectile(projectile);
        this.impact(projectile, target);
      } else {
        projectile.x += ((projectile.tx - projectile.x) / remaining) * step;
        projectile.y += ((projectile.ty - projectile.y) / remaining) * step;
      }
    }
  }

  private impact(projectile: Projectile, target: Enemy | undefined): void {
    const { tx: x, ty: y, splash, damageType, damage } = projectile;
    this.events.push({ type: 'impact', x, y, splash, damageType });
    if (splash > 0) {
      for (const enemy of [...this.enemies]) {
        if (Math.hypot(enemy.x - x, enemy.y - y) <= splash + enemy.type.radius) this.hit(enemy, damage, damageType);
      }
    } else if (target) {
      this.hit(target, damage, damageType);
    }
  }

  private hit(enemy: Enemy, baseDamage: number, damageType: DamageType): void {
    const multiplier = damageMultiplier(enemy.type, damageType);
    const damage = baseDamage * multiplier;
    enemy.hp -= damage;
    this.events.push({ type: 'enemyHit', enemy, damage, multiplier, damageType });
    if (enemy.hp <= 0) {
      this.coins += enemy.type.reward;
      this.events.push({ type: 'enemyKilled', enemy, reward: enemy.type.reward });
      this.removeEnemy(enemy);
    }
  }

  private removeProjectile(projectile: Projectile): void {
    this.projectiles.splice(this.projectiles.indexOf(projectile), 1);
  }

  private removeEnemy(enemy: Enemy): void {
    const index = this.enemies.indexOf(enemy);
    if (index < 0) return;
    this.enemies.splice(index, 1);
    const entry = this.spawners.find((s) => s.wave === enemy.wave);
    if (!entry) return;
    entry.remaining--;
    if (entry.remaining === 0 && entry.spawner.done && this.baseHp > 0) {
      const bonus = waveBonus(entry.wave);
      this.coins += bonus;
      this.events.push({ type: 'waveCleared', wave: entry.wave, bonus });
    }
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
