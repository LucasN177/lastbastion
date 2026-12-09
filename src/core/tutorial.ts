import type { Game } from './game';

/** What the player did, as far as the tutorial cares. */
export type TutorialSignal =
  | 'buildMenu'
  | 'towerBuilt'
  | 'waveStarted'
  | 'waveCleared'
  | 'towerPanel'
  | 'towerUpgraded'
  | 'abilityAiming'
  | 'abilityUsed'
  | 'speedChanged'
  | 'won';

/** What to point at while a step is shown. */
export type TutorialTarget =
  | { kind: 'slot'; slotId: string }
  | { kind: 'firstTower' }
  | { kind: 'waveButton' }
  | { kind: 'ability' }
  | { kind: 'speedButton' }
  | { kind: 'none' };

export interface TutorialStep {
  text: string;
  /** The step ends when this happens. */
  until: TutorialSignal;
  target: TutorialTarget;
  /** True if the player already did this ahead of time, so the step is skipped. */
  alreadyDone?: (game: Game) => boolean;
}

/** Walks through the steps in order; the player may run ahead, never get stuck. */
export class TutorialProgress {
  private index = 0;

  constructor(private readonly steps: readonly TutorialStep[]) {}

  get step(): TutorialStep | undefined {
    return this.steps[this.index];
  }

  get stepNumber(): number {
    return this.index;
  }

  get finished(): boolean {
    return this.index >= this.steps.length;
  }

  /** Reports a signal. Returns true if the shown step changed. */
  signal(signal: TutorialSignal, game: Game): boolean {
    const before = this.index;
    if (this.step?.until === signal) this.index++;
    this.skipDone(game);
    return this.index !== before;
  }

  /** Skips steps the player has already done. Returns true if the shown step changed. */
  sync(game: Game): boolean {
    const before = this.index;
    this.skipDone(game);
    return this.index !== before;
  }

  private skipDone(game: Game): void {
    while (this.step?.alreadyDone?.(game)) this.index++;
  }
}
