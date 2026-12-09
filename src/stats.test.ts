import { beforeEach, describe, expect, it } from 'vitest';
import { addStat, flushStats, formatPlayTime, loadStats } from './stats';

describe('stats', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    } as Storage;
  });

  it('collects counts and writes them on flush', () => {
    addStat('enemiesDefeated', 3);
    addStat('enemiesDefeated');
    expect(loadStats().enemiesDefeated).toBe(0);
    flushStats();
    expect(loadStats().enemiesDefeated).toBe(4);
    addStat('levelsWon');
    flushStats();
    expect(loadStats()).toMatchObject({ enemiesDefeated: 4, levelsWon: 1, levelsLost: 0 });
  });

  it('formats play time', () => {
    expect(formatPlayTime(40.7)).toBe('40 s');
    expect(formatPlayTime(12 * 60 + 5)).toBe('12 min');
    expect(formatPlayTime(65 * 60)).toBe('1 h 05 min');
  });
});
