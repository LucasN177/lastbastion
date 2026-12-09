import { describe, expect, it } from 'vitest';
import { ENEMIES } from '../config/enemies';
import { TOWERS } from '../config/towers';
import { Game, TICK, waveBonus, type GameEvent } from './game';
import type { LevelDefinition } from './types';

const catalog = { enemies: ENEMIES, towers: TOWERS };

function level(overrides: Partial<LevelDefinition> = {}): LevelDefinition {
  return {
    id: 'test',
    name: 'Test',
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

describe('Game', () => {
  it('builds towers for coins and rejects invalid builds', () => {
    const game = new Game(level(), catalog);
    expect(game.build('a', 'slingshot').ok).toBe(true);
    expect(game.coins).toBe(50);
    expect(game.build('a', 'slingshot')).toEqual({ ok: false, reason: 'occupied' });
    expect(game.build('b', 'spear')).toEqual({ ok: false, reason: 'notEnoughCoins' });
    expect(game.build('x', 'slingshot')).toEqual({ ok: false, reason: 'unknownSlot' });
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
    const kill = events.find((e) => e.type === 'enemyKilled');
    expect(kill).toBeDefined();
    expect(game.baseHp).toBe(5);
    expect(game.coins).toBe(50 + ENEMIES.tribesman.reward + waveBonus(1));
    expect(game.status).toBe('won');
  });

  it('only starts the next wave after the current one has spawned', () => {
    const game = new Game(level({ waves: [{ groups: [{ enemy: 'wolf', count: 3, interval: 1 }] }, { groups: [{ enemy: 'wolf', count: 1, interval: 1 }] }] }), catalog);
    expect(game.startNextWave()).toBe(true);
    expect(game.canStartWave).toBe(false);
    run(game, 2.5);
    expect(game.canStartWave).toBe(true);
    expect(game.startNextWave()).toBe(true);
    expect(game.canStartWave).toBe(false);
  });
});
