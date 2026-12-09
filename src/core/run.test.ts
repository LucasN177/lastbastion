import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../config/abilities';
import { ENEMIES } from '../config/enemies';
import { LEVELS } from '../config/levels';
import { TOWERS } from '../config/towers';
import { baseModifiers, Game, TICK } from './game';

const catalog = { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES };
const level = LEVELS.find((l) => l.id === 'stone-2')!;
const modifiers = { ...baseModifiers(), abilities: ['rockfall' as const] };

/** Runs until the current wave is cleared (or the game ends). */
function finishWave(game: Game): void {
  for (let i = 0; i < 60 * 600 && !game.isCalm; i++) game.update(TICK);
}

describe('run snapshots', () => {
  it('only exist between waves', () => {
    const game = new Game(level, catalog, modifiers);
    expect(game.snapshot()).toBeDefined();
    game.build(level.slots[0]!.id, 'slingshot');
    game.startNextWave();
    game.update(TICK * 120);
    for (let i = 0; i < 120; i++) game.update(TICK);
    expect(game.enemies.length > 0 || !game.isCalm).toBe(true);
    expect(game.snapshot()).toBeUndefined();
  });

  it('restore the state of the run', () => {
    const game = new Game(level, catalog, modifiers);
    game.coins = 2000;
    game.build(level.slots[0]!.id, 'slingshot');
    game.upgrade(level.slots[0]!.id);
    game.setTargeting(level.slots[0]!.id, 'strongest');
    game.build(level.slots[1]!.id, 'camp');
    game.startNextWave();
    finishWave(game);
    const snapshot = game.snapshot()!;
    expect(snapshot.wave).toBe(1);

    const copy = Game.restore(level, catalog, modifiers, JSON.parse(JSON.stringify(snapshot)));
    expect(copy.snapshot()).toEqual(snapshot);
    expect(copy.status).toBe('running');
    expect(copy.canStartWave).toBe(true);
    expect(copy.towerAt(level.slots[0]!.id)?.targeting).toBe('strongest');
    expect(copy.soldiers.length).toBe(game.soldiers.length);
  });

  it('continue to the same result as the original run', () => {
    const play = (game: Game) => {
      while (game.canStartWave) {
        game.startNextWave();
        finishWave(game);
      }
      return { status: game.status, baseHp: game.baseHp, coins: game.coins };
    };
    const setup = () => {
      const game = new Game(level, catalog, modifiers);
      game.coins = 3000;
      for (const slot of level.slots.slice(0, 5)) game.build(slot.id, 'slingshot');
      game.startNextWave();
      finishWave(game);
      return game;
    };
    const original = setup();
    const resumed = Game.restore(level, catalog, modifiers, original.snapshot()!);
    expect(play(resumed)).toEqual(play(original));
  });

  it('start a fresh level before the first wave', () => {
    const game = new Game(level, catalog, modifiers);
    const copy = Game.restore(level, catalog, modifiers, game.snapshot()!);
    expect(copy.status).toBe('ready');
    expect(copy.coins).toBe(game.coins);
  });

  it('skip towers that no longer fit the level', () => {
    const game = new Game(level, catalog, modifiers);
    const snapshot = game.snapshot()!;
    snapshot.towers.push({ slotId: 'nope', type: 'slingshot', level: 0, invested: 50, targeting: 'first' });
    expect(Game.restore(level, catalog, modifiers, snapshot).towers).toHaveLength(0);
  });
});
