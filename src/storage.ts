import type { EraId } from './config/eras';
import { migrate, newSave, type SaveData } from './core/campaign';
import type { RunSnapshot } from './core/game';

const KEY = 'lastbastion.save';
/** The level in progress, at most one. */
const RUN_KEY = 'lastbastion.run';

export function loadGame(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : newSave();
  } catch {
    return newSave();
  }
}

let persistRequested = false;

export function saveGame(save: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage full or blocked: progress for this session only.
  }
  if (!persistRequested) {
    persistRequested = true;
    // Ask the browser not to evict the save (iOS/Android clear site data under storage pressure).
    void navigator.storage?.persist?.().catch(() => false);
  }
}

/** The level in progress, if the player left one between waves. */
export function loadRun(): RunSnapshot | undefined {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return undefined;
    const run = JSON.parse(raw) as RunSnapshot;
    return typeof run.levelId === 'string' && Array.isArray(run.towers) ? run : undefined;
  } catch {
    return undefined;
  }
}

export function saveRun(run: RunSnapshot): void {
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify(run));
  } catch {
    // Storage full or blocked: the run just cannot be resumed.
  }
}

export function clearRun(): void {
  try {
    localStorage.removeItem(RUN_KEY);
  } catch {
    // Nothing to clear.
  }
}

const TUTORIAL_KEY = 'lastbastion.tutorial';

/** Whether the player has finished the tutorial once. */
export function isTutorialDone(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === 'done';
  } catch {
    return false;
  }
}

export function markTutorialDone(): void {
  try {
    localStorage.setItem(TUTORIAL_KEY, 'done');
  } catch {
    // Then the tutorial is offered again next time; harmless.
  }
}

const ENDLESS_KEY = 'lastbastion.endless';

/** Best number of waves survived in an endless run, per era. */
export function loadEndlessRecords(): Partial<Record<EraId, number>> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(ENDLESS_KEY) ?? '{}');
    if (!raw || typeof raw !== 'object') return {};
    const records: Partial<Record<EraId, number>> = {};
    for (const [era, best] of Object.entries(raw)) {
      if (typeof best === 'number' && Number.isFinite(best) && best >= 0) records[era as EraId] = Math.floor(best);
    }
    return records;
  } catch {
    return {};
  }
}

export function saveEndlessRecord(era: EraId, waves: number): void {
  try {
    localStorage.setItem(ENDLESS_KEY, JSON.stringify({ ...loadEndlessRecords(), [era]: waves }));
  } catch {
    // Storage full or blocked: the record is simply not kept.
  }
}
