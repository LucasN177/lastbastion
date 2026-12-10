import { loadSettings, updateSettings } from '../settings';

export type SfxName =
  | 'click'
  | 'deny'
  | 'shoot'
  | 'spear'
  | 'fire'
  | 'gun'
  | 'cannon'
  | 'rocket'
  | 'laser'
  | 'railgun'
  | 'hit'
  | 'kill'
  | 'baseHit'
  | 'build'
  | 'upgrade'
  | 'sell'
  | 'wave'
  | 'won'
  | 'lost';

/** Minimum seconds between two plays of the same sound, so big waves don't turn into noise. */
const MIN_GAP: Partial<Record<SfxName, number>> = { shoot: 0.07, spear: 0.08, fire: 0.1, gun: 0.06, cannon: 0.15, rocket: 0.12, laser: 0.09, railgun: 0.15, hit: 0.05, kill: 0.06 };

/**
 * Tiny synthesized sound effects via Web Audio: no audio files to download,
 * which keeps the PWA small. Browsers only allow audio after a user gesture,
 * so `unlock()` must be called from a pointer event.
 */
class Sfx {
  private ctx?: AudioContext;
  private master?: GainNode;
  private noiseBuffer?: AudioBuffer;
  private lastPlayed = new Map<SfxName, number>();
  private _enabled = loadSettings().sound;

  get enabled(): boolean {
    return this._enabled;
  }

  set enabled(value: boolean) {
    this._enabled = value;
    updateSettings({ sound: value });
  }

  /** The shared audio context, once a tap has unlocked audio. */
  get context(): AudioContext | undefined {
    return this.ctx;
  }

  unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.3;
      this.master.connect(this.ctx.destination);
      const length = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!this._enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const gap = MIN_GAP[name] ?? 0;
    if (now - (this.lastPlayed.get(name) ?? -1) < gap) return;
    this.lastPlayed.set(name, now);

    switch (name) {
      case 'click':
        this.tone(660, 660, 0.05, 'square', 0.15);
        break;
      case 'deny':
        this.tone(220, 160, 0.15, 'square', 0.2);
        break;
      case 'shoot':
        this.noise(0.05, 0.25, 1800);
        break;
      case 'spear':
        this.noise(0.12, 0.25, 900);
        this.tone(500, 250, 0.12, 'triangle', 0.1);
        break;
      case 'fire':
        this.noise(0.25, 0.3, 500);
        break;
      case 'gun':
        // A sharp crack.
        this.noise(0.05, 0.3, 3200);
        this.tone(900, 200, 0.04, 'square', 0.06);
        break;
      case 'cannon':
        // A low boom with a rumble.
        this.tone(110, 38, 0.45, 'sine', 0.45);
        this.noise(0.4, 0.3, 600);
        break;
      case 'rocket':
        // A rising whoosh, then the bang.
        this.tone(300, 900, 0.18, 'sawtooth', 0.08);
        this.noise(0.3, 0.25, 1400);
        break;
      case 'laser':
        // A short, falling zap.
        this.tone(1800, 500, 0.09, 'square', 0.07);
        break;
      case 'railgun':
        // A rising whine, then the crack of the slug.
        this.tone(400, 2400, 0.12, 'sawtooth', 0.06);
        this.tone(160, 50, 0.3, 'sine', 0.35, 0.12);
        this.noise(0.15, 0.25, 5000);
        break;
      case 'hit':
        this.tone(180, 90, 0.06, 'triangle', 0.25);
        break;
      case 'kill':
        this.tone(880, 1320, 0.08, 'square', 0.08);
        break;
      case 'baseHit':
        this.tone(120, 50, 0.35, 'sawtooth', 0.35);
        this.noise(0.25, 0.3, 300);
        break;
      case 'build':
        this.tone(200, 200, 0.06, 'square', 0.2);
        this.tone(300, 300, 0.08, 'square', 0.2, 0.08);
        break;
      case 'upgrade':
        [440, 554, 660].forEach((f, i) => this.tone(f, f, 0.09, 'square', 0.15, i * 0.08));
        break;
      case 'sell':
        this.tone(660, 330, 0.18, 'triangle', 0.2);
        break;
      case 'wave':
        this.tone(220, 220, 0.25, 'sawtooth', 0.15);
        this.tone(330, 330, 0.35, 'sawtooth', 0.15, 0.2);
        break;
      case 'won':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.2, 'square', 0.15, i * 0.15));
        break;
      case 'lost':
        [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * 0.97, 0.3, 'sawtooth', 0.15, i * 0.22));
        break;
    }
  }

  private tone(from: number, to: number, duration: number, type: OscillatorType, volume: number, delay = 0): void {
    const ctx = this.ctx!;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain).connect(this.master!);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private noise(duration: number, volume: number, cutoff: number): void {
    const ctx = this.ctx!;
    const start = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter).connect(gain).connect(this.master!);
    source.start(start);
    source.stop(start + duration + 0.02);
  }
}

export const sfx = new Sfx();
