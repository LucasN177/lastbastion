export interface Settings {
  /** Sound effects. */
  sound: boolean;
  /** Background music. */
  music: boolean;
  /** Vibration on hits, building and the end of a level (phones only). */
  vibration: boolean;
  /** Fewer particles and no damage numbers: calmer picture, longer battery life. */
  reducedEffects: boolean;
  /** Auto mode: the next wave starts by itself once the current one is beaten. */
  autoWaves: boolean;
}

const KEY = 'lastbastion.settings.v1';
const DEFAULTS: Settings = { sound: true, music: true, vibration: true, reducedEffects: false, autoWaves: false };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private mode or storage full: settings just don't persist.
  }
}

/** Changes some settings and keeps the rest. Returns the new settings. */
export function updateSettings(change: Partial<Settings>): Settings {
  const settings = { ...loadSettings(), ...change };
  saveSettings(settings);
  return settings;
}
