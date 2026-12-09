import { migrate, newSave, type SaveData } from './core/campaign';

const KEY = 'lastbastion.save';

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
