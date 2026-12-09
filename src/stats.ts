/** Lifetime statistics, shown in the settings. Kept apart from the save so they survive a reset. */
export interface Stats {
  enemiesDefeated: number;
  bossesDefeated: number;
  wavesCleared: number;
  levelsWon: number;
  levelsLost: number;
  towersBuilt: number;
  abilitiesUsed: number;
  /** Seconds spent in levels. */
  playSeconds: number;
}

const KEY = 'lastbastion.stats';
const EMPTY: Stats = {
  enemiesDefeated: 0,
  bossesDefeated: 0,
  wavesCleared: 0,
  levelsWon: 0,
  levelsLost: 0,
  towersBuilt: 0,
  abilitiesUsed: 0,
  playSeconds: 0,
};

export function loadStats(): Stats {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Stats>) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

/** Counts collected during play; written with flush() so a big wave is not hundreds of writes. */
let pending: Partial<Stats> = {};

export function addStat(key: keyof Stats, amount = 1): void {
  pending[key] = (pending[key] ?? 0) + amount;
}

export function flushStats(): void {
  if (Object.keys(pending).length === 0) return;
  const stats = loadStats();
  for (const [key, value] of Object.entries(pending) as [keyof Stats, number][]) stats[key] += value;
  pending = {};
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    // Storage full: statistics are not important enough to fail over.
  }
}

/** "1 h 05 min", "12 min" or "40 s". */
export function formatPlayTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes === 0) return `${Math.floor(seconds)} s`;
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${String(minutes % 60).padStart(2, '0')} min` : `${minutes} min`;
}
