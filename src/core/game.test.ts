import { ABILITIES } from '../config/abilities';
import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../config/enemies';
import { TOWERS } from '../config/towers';
import { Game, TICK, sellValue, towerStats, waveBonus, type GameEvent , NO_MODIFIERS, baseModifiers } from './game';
import type { EnemyTypeId, LevelDefinition, Modifiers } from './types';

const catalog = { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES };

function level(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  return {
    id: 'test',
    name: 'Test',
    reward: 100,
    era: 'stone',
    startCoins: 100,
    baseHp: 5,
    path: [
      { x: 0, y: 0 },
      { x: 600, y: 0 },
    ],
    slots: [
      { id: 'a', x: 300, y: 60 },
      { id: 'b', x: 400, y: 60 },
    ],
    waves: [{ groups: [{ enemy: 'tribesman', count: 1, interval: 1 }] }],
    ...overrides,
  };
}

function run(game: Game, seconds: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds && !game.isOver; t += TICK) events.push(...game.update());
  return events;
}

/** Places enemies directly on the path, bypassing waves. */
function place(game: Game, enemies: { type: EnemyTypeId; distance: number; hp?: number }[]): void {
  game.startNextWave();
  for (const [i, e] of enemies.entries()) {
    const type = ENEMIES[e.type];
    game.enemies.push({ id: 1000 + i, type, hp: e.hp ?? type.hp, wave: 99, distance: e.distance, stunLeft: 0, ...game.path.positionAt(e.distance) });
  }
}

describe('Game', () => {
  it('builds towers for coins and rejects invalid builds', () => {
    const game = new Game(level(), catalog);
    expect(game.build('a', 'slingshot').ok).toBe(true);
    expect(game.coins).toBe(50);
    expect(game.build('a', 'slingshot')).toEqual({ ok: false, reason: 'occupied' });
    expect(game.build('b', 'spear')).toEqual({ ok: false, reason: 'notEnoughCoins' });
    expect(game.build('x', 'slingshot')).toEqual({ ok: false, reason: 'unknownSlot' });
  });

  it('upgrades towers up to their max level', () => {
    const game = new Game(level({ startCoins: 1000 }), catalog);
    game.build('a', 'slingshot');
    expect(game.upgrade('a').ok).toBe(true);
    expect(game.upgrade('a').ok).toBe(true);
    expect(game.upgrade('a')).toEqual({ ok: false, reason: 'maxLevel' });
    const tower = game.towerAt('a')!;
    expect(tower.level).toBe(2);
    expect(towerStats(tower)).toBe(TOWERS.slingshot.levels[2]);
    expect(tower.invested).toBe(50 + 40 + 70);
    expect(game.coins).toBe(1000 - 160);
    expect(game.upgrade('b')).toEqual({ ok: false, reason: 'noTower' });
  });

  it('refuses upgrades it cannot afford', () => {
    const game = new Game(level({ startCoins: 60 }), catalog);
    game.build('a', 'slingshot');
    expect(game.upgrade('a')).toEqual({ ok: false, reason: 'notEnoughCoins' });
  });

  it('sells towers for part of the coins spent and frees the slot', () => {
    const game = new Game(level({ startCoins: 1000 }), catalog);
    game.build('a', 'spear');
    game.upgrade('a');
    const tower = game.towerAt('a')!;
    expect(sellValue(tower)).toBe(Math.floor(140 * 0.7));
    expect(game.sell('a')).toBe(98);
    expect(game.coins).toBe(1000 - 140 + 98);
    expect(game.towerAt('a')).toBeUndefined();
    expect(game.build('a', 'slingshot').ok).toBe(true);
  });

  it('does not simulate before the first wave', () => {
    const game = new Game(level(), catalog);
    expect(run(game, 5)).toEqual([]);
    expect(game.status).toBe('ready');
  });

  it('loses base HP when enemies reach the end and ends the game at zero', () => {
    const game = new Game(level({ baseHp: 1 }), catalog);
    game.startNextWave();
    const events = run(game, 20);
    expect(events.some((e) => e.type === 'baseHit')).toBe(true);
    expect(game.baseHp).toBe(0);
    expect(game.status).toBe('lost');
  });

  it('kills enemies with towers, pays rewards and the wave bonus, and wins', () => {
    const game = new Game(level(), catalog);
    game.build('a', 'slingshot');
    game.startNextWave();
    const events = run(game, 20);
    expect(events.find((e) => e.type === 'enemyKilled')).toBeDefined();
    expect(game.baseHp).toBe(5);
    expect(game.coins).toBe(50 + ENEMIES.tribesman.reward + waveBonus(1));
    expect(game.status).toBe('won');
  });

  it('only starts the next wave after the current one has spawned', () => {
    const game = new Game(
      level({ waves: [{ groups: [{ enemy: 'wolf', count: 3, interval: 1 }] }, { groups: [{ enemy: 'wolf', count: 1, interval: 1 }] }] }),
      catalog,
    );
    expect(game.startNextWave()).toBe(true);
    expect(game.canStartWave).toBe(false);
    run(game, 2.5);
    expect(game.canStartWave).toBe(true);
    expect(game.startNextWave()).toBe(true);
    expect(game.canStartWave).toBe(false);
  });

  it('applies resistances per damage type', () => {
    const game = new Game(level({ startCoins: 1000 }), catalog);
    game.build('a', 'spear');
    place(game, [{ type: 'shieldbearer', distance: 300 }]);
    const hit = run(game, 2).find((e) => e.type === 'enemyHit');
    expect(hit).toMatchObject({ damage: 28 * 0.4, multiplier: 0.4, damageType: 'pierce' });
  });

  it('deals splash damage to every enemy around the impact', () => {
    const game = new Game(level({ startCoins: 1000 }), catalog);
    game.build('a', 'fire');
    place(game, [
      { type: 'tribesman', distance: 300 },
      { type: 'tribesman', distance: 330 },
      { type: 'tribesman', distance: 480 },
    ]);
    const hits = run(game, 0.5).filter((e) => e.type === 'enemyHit');
    const hitIds = new Set(hits.map((e) => (e.type === 'enemyHit' ? e.enemy.id : 0)));
    expect(hitIds).toEqual(new Set([1000, 1001]));
  });

  it.each([
    ['first', 1001],
    ['last', 1000],
    ['strongest', 1002],
    ['nearest', 1002],
  ] as const)('targets by priority %s', (priority, expectedId) => {
    const game = new Game(level({ startCoins: 1000 }), catalog);
    game.build('a', 'spear');
    game.setTargeting('a', priority);
    // Tower at x=300; enemies left, far right and right below it.
    place(game, [
      { type: 'wolf', distance: 150 },
      { type: 'wolf', distance: 480 },
      { type: 'brute', distance: 310 },
    ]);
    const fired = run(game, TICK).find((e) => e.type === 'towerFired');
    expect(fired?.type === 'towerFired' && fired.projectile.targetId).toBe(expectedId);
  });
});

describe('troops', () => {
  const troopLevel = () => level({ startCoins: 1000, waves: [{ groups: [{ enemy: 'brute', count: 1, interval: 1 }] }] });

  it('stations soldiers at a rally point on the path next to the barracks', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    const tower = game.towerAt('a')!;
    expect(tower.rally).toEqual({ x: 300, y: 0 });
    expect(game.soldiersOf(tower)).toHaveLength(2);
    run(game, 3);
    for (const soldier of game.soldiersOf(tower)) expect(Math.hypot(soldier.x - 300, soldier.y)).toBeLessThan(25);
  });

  it('blocks an enemy and fights it in melee', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    run(game, 3);
    place(game, [{ type: 'tribesman', distance: 230 }]);
    const enemy = game.enemies.find((e) => e.id === 1000)!;
    run(game, 2);
    expect(enemy.blockedBy).toBeDefined();
    const stoppedAt = enemy.distance;
    run(game, 1);
    expect(enemy.distance).toBe(stoppedAt);
    expect(enemy.hp).toBeLessThan(ENEMIES.tribesman.hp);
  });

  it('lets soldiers fall to strong enemies and return after the respawn time', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    run(game, 3);
    place(game, [{ type: 'mammoth', distance: 240 }]);
    const events = run(game, 8);
    expect(events.some((e) => e.type === 'soldierDied')).toBe(true);
    const fallen = game.soldiers.find((s) => s.respawnLeft > 0)!;
    expect(fallen).toBeDefined();
    run(game, towerStats(game.towerAt('a')!).troops!.respawn + 0.1);
    expect(fallen.respawnLeft === 0 || fallen.hp < fallen.maxHp).toBe(true);
  });

  it('only accepts rally points on the path within range', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    expect(game.setRally('a', { x: 360, y: 20 })).toEqual({ ok: true, point: { x: 360, y: 0 } });
    expect(game.setRally('a', { x: 360, y: 200 })).toEqual({ ok: false, reason: 'offPath' });
    expect(game.setRally('a', { x: 590, y: 0 })).toEqual({ ok: false, reason: 'outOfRange' });
    game.build('b', 'slingshot');
    expect(game.setRally('b', { x: 400, y: 0 })).toEqual({ ok: false, reason: 'notBarracks' });
  });

  it('releases blocked enemies when the barracks is sold', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    run(game, 3);
    place(game, [{ type: 'brute', distance: 240 }]);
    run(game, 2);
    const enemy = game.enemies.find((e) => e.id === 1000)!;
    expect(enemy.blockedBy).toBeDefined();
    game.sell('a');
    expect(game.soldiers).toHaveLength(0);
    expect(enemy.blockedBy).toBeUndefined();
    const before = enemy.distance;
    run(game, 0.5);
    expect(enemy.distance).toBeGreaterThan(before);
  });

  it('adds soldiers and hit points on upgrades and applies the troop bonus', () => {
    const game = new Game(troopLevel(), catalog, { ...NO_MODIFIERS, troopHp: 1.5 });
    game.build('a', 'camp');
    const tower = game.towerAt('a')!;
    expect(game.soldiersOf(tower)[0]!.maxHp).toBe(180);
    game.upgrade('a');
    game.upgrade('a');
    expect(game.soldiersOf(tower)).toHaveLength(3);
    expect(game.soldiersOf(tower).every((s) => s.maxHp === 390)).toBe(true);
  });

  it('does not fire projectiles from barracks', () => {
    const game = new Game(troopLevel(), catalog);
    game.build('a', 'camp');
    place(game, [{ type: 'tribesman', distance: 250 }]);
    const events = run(game, 2);
    expect(events.some((e) => e.type === 'towerFired')).toBe(false);
  });
});

describe('abilities', () => {
  const withAbilities = (): Modifiers => ({ ...baseModifiers(), abilities: ['rockfall', 'fireArrows'] });

  it('only offers the abilities the bastion brings', () => {
    const game = new Game(level(), catalog, NO_MODIFIERS);
    expect(game.useAbility('rockfall', { x: 0, y: 0 })).toEqual({ ok: false, reason: 'unavailable' });
    expect(new Game(level(), catalog, withAbilities()).abilities.map((a) => a.id)).toEqual(['rockfall', 'fireArrows']);
  });

  it('hits every enemy in the radius, stuns them and starts the cooldown', () => {
    const game = new Game(level(), catalog, withAbilities());
    expect(game.useAbility('rockfall', { x: 0, y: 0 })).toEqual({ ok: false, reason: 'notRunning' });
    place(game, [{ type: 'brute', distance: 300 }, { type: 'brute', distance: 320 }, { type: 'brute', distance: 550 }]);
    const [a, b, far] = game.enemies;
    const point = game.path.positionAt(310);
    expect(game.useAbility('rockfall', point)).toEqual({ ok: true });
    const events = game.update();
    expect(events.some((e) => e.type === 'abilityUsed')).toBe(true);
    const blunt = a!.type.resist?.blunt ?? 1;
    expect(a!.hp).toBe(a!.type.hp - ABILITIES.rockfall.damage * blunt);
    expect(b!.hp).toBe(b!.type.hp - ABILITIES.rockfall.damage * blunt);
    expect(far!.hp).toBe(far!.type.hp);
    const before = a!.distance;
    run(game, 0.5);
    expect(a!.distance).toBe(before);
    run(game, 0.5);
    expect(a!.distance).toBeGreaterThan(before);
    expect(game.useAbility('rockfall', point)).toEqual({ ok: false, reason: 'cooldown' });
    expect(game.abilityCooldowns.rockfall).toBeCloseTo(ABILITIES.rockfall.cooldown - 1, 0);
  });

  it('burns enemies over time and pays the reward when they burn down', () => {
    const game = new Game(level(), catalog, withAbilities());
    place(game, [{ type: 'brute', distance: 300, hp: 100 }]);
    const enemy = game.enemies[0]!;
    const coins = game.coins;
    game.useAbility('fireArrows', game.path.positionAt(300));
    expect(enemy.hp).toBe(100 - ABILITIES.fireArrows.damage);
    run(game, 0.5);
    expect(enemy.hp).toBeLessThan(100 - ABILITIES.fireArrows.damage);
    run(game, 1.5);
    expect(game.enemies).not.toContain(enemy);
    expect(game.coins).toBeGreaterThan(coins);
  });

  it('applies research bonuses to abilities, damage types, range and troops', () => {
    const modifiers: Modifiers = { ...withAbilities(), abilityPower: 1.5, abilityCooldown: 0.5, range: 1.1, typeDamage: { pierce: 1.2, blunt: 1, fire: 1 }, troopDamage: 2 };
    const game = new Game(level(), catalog, modifiers);
    const rockfall = game.abilities[0]!;
    expect([rockfall.damage, rockfall.cooldown, rockfall.stun]).toEqual([ABILITIES.rockfall.damage * 1.5, Math.round(ABILITIES.rockfall.cooldown * 0.5), Math.round(ABILITIES.rockfall.stun! * 15) / 10]);
    const spear = game.build('a', 'spear');
    expect(spear.ok).toBe(true);
    const tower = game.towerAt('a')!;
    expect(game.towerDamage(tower)).toBeCloseTo(tower.type.levels[0]!.damage * 1.2);
    expect(game.towerRange(tower)).toBe(Math.round(tower.type.levels[0]!.range * 1.1));
  });
});
