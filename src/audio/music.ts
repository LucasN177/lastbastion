import { ERAS, eraIndex, type EraId } from '../config/eras';
import { loadSettings, updateSettings } from '../settings';
import { sfx } from './sfx';

/**
 * Background music, generated live with Web Audio like the sound effects: a
 * drone, a drum pattern and a melody that wanders through the era's scale.
 * No files to download, and it never repeats exactly.
 */

type Voice = 'pluck' | 'lyre' | 'flute' | 'organ' | 'synth' | 'glass';

interface Mood {
  bpm: number;
  /** Frequency of the lowest melody note. */
  root: number;
  /** Semitones of the scale above the root. */
  scale: number[];
  voice: Voice;
  /** 16 steps of eighth notes: 0 rest, 1 soft, 2 accent. */
  drums: number[];
}

const MOODS: Partial<Record<EraId, Mood>> = {
  // Frame drums and a bone flute feel: minor pentatonic.
  stone: { bpm: 84, root: 220, scale: [0, 3, 5, 7, 10], voice: 'pluck', drums: [2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 1, 0, 1, 0, 0] },
  // Lyre in a Phrygian-dominant scale.
  bronze: { bpm: 92, root: 196, scale: [0, 1, 4, 5, 7, 8, 10], voice: 'lyre', drums: [2, 0, 1, 0, 0, 1, 1, 0, 2, 0, 1, 0, 1, 0, 0, 0] },
  // Recorder in Dorian over a slow march.
  medieval: { bpm: 76, root: 293.7, scale: [0, 2, 3, 5, 7, 9, 10], voice: 'flute', drums: [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 1, 0] },
  // Fife and drum: a brisk major march.
  gunpowder: { bpm: 104, root: 349.2, scale: [0, 2, 4, 5, 7, 9, 11], voice: 'flute', drums: [2, 0, 1, 1, 2, 0, 1, 0, 2, 0, 1, 1, 2, 1, 2, 0] },
  // A reedy organ over a machine-like beat, harmonic minor.
  industrial: { bpm: 112, root: 164.8, scale: [0, 2, 3, 5, 7, 8, 11], voice: 'organ', drums: [2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1, 1, 1] },
  // A filtered synth bass line over a tight rock beat, natural minor.
  modern: { bpm: 124, root: 146.8, scale: [0, 2, 3, 5, 7, 8, 10], voice: 'synth', drums: [2, 0, 1, 0, 2, 1, 1, 0, 2, 0, 1, 0, 2, 1, 1, 1] },
  // Glassy sine bells in Lydian over a sparse, floating pulse.
  future: { bpm: 96, root: 329.6, scale: [0, 2, 4, 6, 7, 9, 11], voice: 'glass', drums: [2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 0, 1] },
};

/** The mood of an era; eras without their own use the latest earlier one. */
function moodFor(era: EraId): Mood {
  for (let i = eraIndex(era); i >= 0; i--) {
    const mood = MOODS[ERAS[i]!.id];
    if (mood) return mood;
  }
  return MOODS.stone!;
}

const VOLUME = 0.5;
const LOOKAHEAD = 0.4;

class Music {
  private era?: EraId;
  private out?: GainNode;
  private noise?: AudioBuffer;
  private timer?: number;
  private nextTime = 0;
  private step = 0;
  /** Position of the melody in the scale, across two octaves. */
  private degree = 0;
  private _enabled = loadSettings().music;

  get enabled(): boolean {
    return this._enabled;
  }

  set enabled(value: boolean) {
    this._enabled = value;
    updateSettings({ music: value });
    if (value) this.start();
    else this.stop();
  }

  /** Sets the era to play; music starts once audio is unlocked by a tap. */
  play(era: EraId): void {
    this.era = era;
    this.start();
  }

  /** Starts (or resumes) playing if enabled and audio is available. */
  start(): void {
    const ctx = sfx.context;
    if (!this._enabled || !this.era || !ctx || ctx.state !== 'running') return;
    if (!this.out) {
      this.out = ctx.createGain();
      this.out.gain.value = 0;
      this.out.connect(ctx.destination);
      const length = Math.floor(ctx.sampleRate * 0.3);
      this.noise = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    }
    this.out.gain.cancelScheduledValues(ctx.currentTime);
    this.out.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.8);
    if (this.timer === undefined) {
      this.nextTime = ctx.currentTime + 0.1;
      this.timer = window.setInterval(() => this.schedule(), 100);
    }
  }

  stop(): void {
    const ctx = sfx.context;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    if (ctx && this.out) this.out.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
  }

  private schedule(): void {
    const ctx = sfx.context;
    if (!ctx || ctx.state !== 'running' || !this.era) return;
    const mood = moodFor(this.era);
    const stepTime = 60 / mood.bpm / 2;
    // After a pause in the background, skip ahead instead of playing a burst of notes.
    if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.playStep(mood, this.step, this.nextTime, stepTime);
      this.nextTime += stepTime;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(mood: Mood, step: number, time: number, stepTime: number): void {
    const accent = mood.drums[step % 16]!;
    if (accent > 0) this.drum(time, accent === 2 ? 0.5 : 0.25);
    if (step % 32 === 0) this.drone(mood, time, stepTime * 32);

    // The melody breathes: a rest in the last quarter of every 16 steps.
    if (step % 16 >= 12 || step % 2 === 1) return;
    if (step % 8 !== 0 && Math.random() < 0.4) return;
    const span = mood.scale.length * 2;
    this.degree = Math.max(0, Math.min(span - 1, this.degree + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]!));
    // Phrases tend to end on the root.
    if (step % 16 === 10 && Math.random() < 0.5) this.degree = mood.scale.length;
    const octave = Math.floor(this.degree / mood.scale.length);
    const semitones = octave * 12 + mood.scale[this.degree % mood.scale.length]!;
    this.note(mood.voice, mood.root * 2 ** (semitones / 12), time, stepTime * (step % 8 === 0 ? 3 : 2));
  }

  private note(voice: Voice, frequency: number, time: number, length: number): void {
    const ctx = sfx.context!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    let tail: AudioNode = gain;
    switch (voice) {
      case 'pluck':
        osc.type = 'triangle';
        gain.gain.setValueAtTime(0.16, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4);
        break;
      case 'lyre': {
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, time);
        filter.frequency.exponentialRampToValueAtTime(500, time + 0.6);
        gain.connect(filter);
        tail = filter;
        gain.gain.setValueAtTime(0.08, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.9);
        break;
      }
      case 'organ': {
        osc.type = 'square';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        gain.connect(filter);
        tail = filter;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.05, time + 0.03);
        gain.gain.setValueAtTime(0.05, time + length * 0.8);
        gain.gain.exponentialRampToValueAtTime(0.001, time + length + 0.1);
        break;
      }
      case 'synth': {
        // Sawtooth through a closing low-pass: a short, punchy pluck.
        osc.type = 'sawtooth';
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2400, time);
        filter.frequency.exponentialRampToValueAtTime(500, time + length);
        gain.connect(filter);
        tail = filter;
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.045, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + length + 0.05);
        break;
      }
      case 'glass': {
        // A sine bell with a faint shimmer, ringing out.
        osc.type = 'sine';
        const shimmer = ctx.createOscillator();
        const depth = ctx.createGain();
        shimmer.frequency.value = 7;
        depth.gain.value = frequency * 0.004;
        shimmer.connect(depth).connect(osc.frequency);
        shimmer.start(time);
        shimmer.stop(time + Math.max(length, 0.9) + 0.25);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.09, time + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, time + Math.max(length, 0.9) + 0.2);
        break;
      }
      case 'flute': {
        osc.type = 'triangle';
        const vibrato = ctx.createOscillator();
        const depth = ctx.createGain();
        vibrato.frequency.value = 5;
        depth.gain.value = frequency * 0.008;
        vibrato.connect(depth).connect(osc.frequency);
        vibrato.start(time);
        vibrato.stop(time + length + 0.2);
        gain.gain.setValueAtTime(0.001, time);
        gain.gain.exponentialRampToValueAtTime(0.11, time + 0.06);
        gain.gain.setValueAtTime(0.11, time + length * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, time + length + 0.15);
        break;
      }
    }
    osc.frequency.setValueAtTime(frequency, time);
    osc.connect(gain);
    tail.connect(this.out!);
    osc.start(time);
    osc.stop(time + Math.max(length, 0.9) + 0.25);
  }

  private drone(mood: Mood, time: number, length: number): void {
    const ctx = sfx.context!;
    for (const ratio of [0.25, 0.375]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = mood.root * ratio;
      gain.gain.setValueAtTime(0.001, time);
      gain.gain.exponentialRampToValueAtTime(0.06, time + 1.5);
      gain.gain.setValueAtTime(0.06, time + length - 1.5);
      gain.gain.exponentialRampToValueAtTime(0.001, time + length);
      osc.connect(gain).connect(this.out!);
      osc.start(time);
      osc.stop(time + length + 0.05);
    }
  }

  private drum(time: number, volume: number): void {
    const ctx = sfx.context!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.2);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    osc.connect(gain).connect(this.out!);
    osc.start(time);
    osc.stop(time + 0.3);
    // A touch of skin noise on top.
    const hit = ctx.createBufferSource();
    hit.buffer = this.noise!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(volume * 0.25, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    hit.connect(filter).connect(noiseGain).connect(this.out!);
    hit.start(time);
    hit.stop(time + 0.08);
  }
}

export const music = new Music();
