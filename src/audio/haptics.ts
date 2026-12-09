import { loadSettings, updateSettings } from '../settings';

export type HapticKind = 'build' | 'baseHit' | 'ability' | 'won' | 'lost';

/** Vibration patterns in milliseconds; short, so they support rather than distract. */
const PATTERNS: Record<HapticKind, number | number[]> = {
  build: 12,
  ability: 25,
  baseHit: 40,
  won: [40, 60, 40, 60, 80],
  lost: [200],
};

let enabled = loadSettings().vibration;

export const haptics = {
  get enabled(): boolean {
    return enabled;
  },
  set enabled(value: boolean) {
    enabled = value;
    updateSettings({ vibration: value });
  },
  /** Vibrates where the device supports it (Android; iOS Safari ignores it). */
  play(kind: HapticKind): void {
    if (!enabled) return;
    try {
      navigator.vibrate?.(PATTERNS[kind]);
    } catch {
      // Some browsers throw when vibration is blocked.
    }
  },
};
