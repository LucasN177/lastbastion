import { describe, expect, it } from 'vitest';
import { ABILITIES } from '../config/abilities';
import { ENEMIES } from '../config/enemies';
import { TOWERS } from '../config/towers';
import { TUTORIAL_ABILITY, TUTORIAL_LEVEL, TUTORIAL_STEPS } from '../config/tutorial';
import { baseModifiers, Game, TICK } from './game';
import { TutorialProgress } from './tutorial';

const catalog = { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES };
const newGame = () => new Game(TUTORIAL_LEVEL, catalog, { ...baseModifiers(), abilities: [TUTORIAL_ABILITY] });

function runUntilCalm(game: Game): void {
  for (let i = 0; i < 60 * 600 && !game.isCalm; i++) game.update(TICK);
}

describe('tutorial', () => {
  it('walks through the steps in order', () => {
    const game = newGame();
    const tutorial = new TutorialProgress(TUTORIAL_STEPS);
    expect(tutorial.step?.until).toBe('buildMenu');
    tutorial.signal('buildMenu', game);
    game.build('t1', 'slingshot');
    tutorial.signal('towerBuilt', game);
    expect(tutorial.step?.until).toBe('waveStarted');
    game.startNextWave();
    tutorial.signal('waveStarted', game);
    expect(tutorial.step?.until).toBe('waveCleared');
    // Unrelated signals do nothing.
    expect(tutorial.signal('speedChanged', game)).toBe(false);
  });

  it('skips steps the player did ahead of time', () => {
    const game = newGame();
    const tutorial = new TutorialProgress(TUTORIAL_STEPS);
    game.coins = 500;
    game.build('t1', 'slingshot');
    game.upgrade('t1');
    tutorial.sync(game);
    expect(tutorial.step?.until).toBe('waveStarted');
    game.startNextWave();
    tutorial.signal('waveStarted', game);
    runUntilCalm(game);
    tutorial.signal('waveCleared', game);
    // The upgrade steps are already done.
    expect(tutorial.step?.text).toContain('Welle 2');
  });

  it('is won comfortably by a beginner who just follows the steps', () => {
    // One tower, the upgrade after wave 1, a second tower only before the last wave.
    const game = newGame();
    game.build('t1', 'slingshot');
    game.startNextWave();
    runUntilCalm(game);
    game.upgrade('t1');
    game.startNextWave();
    runUntilCalm(game);
    game.build('t2', 'slingshot');
    game.startNextWave();
    runUntilCalm(game);
    for (let i = 0; i < 600 && game.status === 'running'; i++) game.update(TICK);
    expect(game.status).toBe('won');
    expect(game.baseHp).toBeGreaterThanOrEqual(15);
  });

  it('still teaches that one tower alone is not enough', () => {
    const game = newGame();
    game.build('t1', 'slingshot');
    while (game.canStartWave) {
      game.startNextWave();
      runUntilCalm(game);
    }
    expect(game.baseHp).toBeLessThan(game.maxBaseHp);
  });

  it('ends on the win', () => {
    const tutorial = new TutorialProgress(TUTORIAL_STEPS);
    expect(TUTORIAL_STEPS.at(-1)?.until).toBe('won');
    for (const step of TUTORIAL_STEPS) tutorial.signal(step.until, newGame());
    expect(tutorial.finished).toBe(true);
  });
});
