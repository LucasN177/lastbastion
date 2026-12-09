import { Path, type Point } from './path';
import type { EnemyType, EnemyTypeId, LevelDefinition, TowerType, TowerTypeId } from './types';
import { WaveSpawner } from './waves';

export const TICK = 1 / 60;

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
  x: number;
  y: number;
  cooldownLeft: number;
}

export interface Projectile {
  id: number;
  towerType: TowerTypeId;
  targetId: number;
  damage: number;
  speed: number;
  x: number;
  y: number;
}

export type GameStatus = 'ready' | 'running' | 'won' | 'lost';

export type GameEvent =
  | { type: 'enemySpawned'; enemy: Enemy }
  | { type: 'enemyKilled'; enemy: Enemy; reward: number }
  | { type: 'enemyHit'; enemy: Enemy; damage: number }
  | { type: 'baseHit'; enemy: Enemy; damage: number }
  | { type: 'towerFired'; tower: Tower; projectile: Projectile }
  | { type: 'towerBuilt'; tower: Tower }
  | { type: 'waveStarted'; wave: number }
  | { type: 'waveCleared'; wave: number; bonus: number }
  | { type: 'won' }
  | { type: 'lost' };

export type BuildResult = { ok: true; tower: Tower } | { ok: false; reason: 'occupied' | 'unknownSlot' | 'notEnoughCoins' | 'gameOver' };

/** Coins awarded for clearing wave number `wave` (1-based). */
export function waveBonus(wave: number): number {
  return 15 + 5 * wave;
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

  constructor(
    readonly level: LevelDefinition,
    readonly catalog: Catalog,
  ) {
    this.path = new Path(level.path);
    this.coins = level.startCoins;
    this.baseHp = level.baseHp;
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
    if (this.coins < type.cost) return { ok: false, reason: 'notEnoughCoins' };

    this.coins -= type.cost;
    const tower: Tower = { id: this.nextId++, slotId, type, x: slot.x, y: slot.y, cooldownLeft: 0 };
    this.towers.push(tower);
    this.events.push({ type: 'towerBuilt', tower });
    return { ok: true, tower };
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
      const target = this.findTarget(tower);
      if (!target) continue;
      tower.cooldownLeft = tower.type.cooldown;
      const projectile: Projectile = {
        id: this.nextId++,
        towerType: tower.type.id,
        targetId: target.id,
        damage: tower.type.damage,
        speed: tower.type.projectileSpeed,
        x: tower.x,
        y: tower.y,
      };
      this.projectiles.push(projectile);
      this.events.push({ type: 'towerFired', tower, projectile });
    }
  }

  /** Targets the enemy furthest along the path within range ("first"). */
  private findTarget(tower: Tower): Enemy | undefined {
    let best: Enemy | undefined;
    for (const enemy of this.enemies) {
      if (distance(tower, enemy) > tower.type.range) continue;
      if (!best || enemy.distance > best.distance) best = enemy;
    }
    return best;
  }

  private moveProjectiles(dt: number): void {
    for (const projectile of [...this.projectiles]) {
      const target = this.enemies.find((e) => e.id === projectile.targetId);
      if (!target) {
        this.projectiles.splice(this.projectiles.indexOf(projectile), 1);
        continue;
      }
      const step = projectile.speed * dt;
      const remaining = distance(projectile, target);
      if (remaining <= step + target.type.radius) {
        this.projectiles.splice(this.projectiles.indexOf(projectile), 1);
        this.hit(target, projectile.damage);
      } else {
        projectile.x += ((target.x - projectile.x) / remaining) * step;
        projectile.y += ((target.y - projectile.y) / remaining) * step;
      }
    }
  }

  private hit(enemy: Enemy, damage: number): void {
    enemy.hp -= damage;
    this.events.push({ type: 'enemyHit', enemy, damage });
    if (enemy.hp <= 0) {
      this.coins += enemy.type.reward;
      this.events.push({ type: 'enemyKilled', enemy, reward: enemy.type.reward });
      this.removeEnemy(enemy);
    }
  }

  private removeEnemy(enemy: Enemy): void {
    this.enemies.splice(this.enemies.indexOf(enemy), 1);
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
