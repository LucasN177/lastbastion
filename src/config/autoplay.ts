import { buildCost, Game, NO_MODIFIERS, TICK, upgradeCost, type Tower } from '../core/game';
import type { LevelDefinition, Modifiers, TowerTypeId } from '../core/types';
import { ENEMIES } from './enemies';
import { TOWERS } from './towers';

/** Headless players for balancing tests. Not used by the game itself. */

export type Action = [slot: string, tower: TowerTypeId] | [slot: string, 'upgrade'];

const catalog = { enemies: ENEMIES, towers: TOWERS };

function run(level: LevelDefinition, modifiers: Modifiers, decide: (game: Game) => void): Game {
  const game = new Game(level, catalog, modifiers);
  for (let t = 0; t < 1800 && !game.isOver; t += TICK) {
    decide(game);
    if (game.canStartWave && game.enemies.length === 0) game.startNextWave();
    game.update();
  }
  return game;
}

/** Performs the given actions in order, each as soon as it is affordable. */
export function playScripted(level: LevelDefinition, actions: Action[], modifiers: Modifiers = NO_MODIFIERS): Game {
  const queue = [...actions];
  return run(level, modifiers, (game) => {
    while (queue.length > 0) {
      const [slot, what] = queue[0]!;
      const tower = game.towerAt(slot);
      const cost = what === 'upgrade' ? (tower ? upgradeCost(tower) : undefined) : buildCost(TOWERS[what]);
      if (cost === undefined || game.coins < cost) break;
      if (what === 'upgrade') game.upgrade(slot);
      else game.build(slot, what);
      queue.shift();
    }
  });
}

export const DEFAULT_MIX: readonly TowerTypeId[] = ['slingshot', 'spear', 'fire', 'slingshot', 'spear'];

/**
 * A reasonable but unspectacular player: fills slots in order with a fixed mix
 * of tower types, then keeps buying the cheapest available upgrade.
 */
export function playGreedy(
  level: LevelDefinition,
  modifiers: Modifiers = NO_MODIFIERS,
  mix: readonly TowerTypeId[] = DEFAULT_MIX,
  upgrades = true,
): Game {
  let built = 0;
  return run(level, modifiers, (game) => {
    for (;;) {
      const slot = level.slots.find((s) => !game.towerAt(s.id));
      if (slot) {
        const type = mix[built % mix.length]!;
        if (game.coins < buildCost(TOWERS[type])) return;
        game.build(slot.id, type);
        built++;
        continue;
      }
      if (!upgrades) return;
      let cheapest: { tower: Tower; cost: number } | undefined;
      for (const tower of game.towers) {
        const cost = upgradeCost(tower);
        if (cost !== undefined && (!cheapest || cost < cheapest.cost)) cheapest = { tower, cost };
      }
      if (!cheapest || game.coins < cheapest.cost) return;
      game.upgrade(cheapest.tower.slotId);
    }
  });
}
