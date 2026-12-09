import { loadSettings } from '../settings';
import Phaser from 'phaser';
import { css, FONT_SANS, fontPx, SIGNAL, TYPE } from './theme';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface Ring {
  x: number;
  y: number;
  radius: number;
  life: number;
  color: number;
}

const MAX_PARTICLES = 300;

/** Cheap particles drawn into a single Graphics object; no per-particle game objects. */
export class Particles {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly particles: Particle[] = [];
  private readonly rings: Ring[] = [];

  /** Share of particles drawn; lower with reduced effects. */
  private readonly density = loadSettings().reducedEffects ? 0.35 : 1;

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
  }

  burst(x: number, y: number, color: number, count: number, speed = 120, size = 3, life = 0.4): void {
    const shown = Math.max(1, Math.round(count * this.density));
    for (let i = 0; i < shown; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v, life, maxLife: life, size, color });
    }
  }

  ring(x: number, y: number, radius: number, color: number): void {
    this.rings.push({ x, y, radius, life: 0.3, color });
  }

  update(dt: number): void {
    const g = this.g.clear();
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]!;
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / 0.3;
      g.lineStyle(4, r.color, 0.6 * (1 - t)).strokeCircle(r.x, r.y, r.radius * (0.6 + 0.4 * t));
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]!;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
      g.fillStyle(p.color, p.life / p.maxLife).fillCircle(p.x, p.y, p.size);
    }
  }
}

/** Pool of floating texts (damage numbers, rewards) that are reused instead of recreated. */
export class FloatingTexts {
  private readonly pool: Phaser.GameObjects.Text[] = [];
  private next = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    size = 40,
  ) {
    for (let i = 0; i < size; i++) {
      this.pool.push(
        scene.add
          .text(0, 0, '', { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: css(SIGNAL.neutral), stroke: css(SIGNAL.shadow), strokeThickness: 4 })
          .setOrigin(0.5)
          .setDepth(depth)
          .setVisible(false),
      );
    }
  }

  show(x: number, y: number, text: string, color: string, fontSize: number = TYPE.body, rise = 36, duration = 700): void {
    const t = this.pool[this.next]!;
    this.next = (this.next + 1) % this.pool.length;
    this.scene.tweens.killTweensOf(t);
    t.setText(text).setColor(color).setFontSize(fontSize).setPosition(x, y).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: t,
      y: y - rise,
      alpha: 0,
      duration,
      ease: 'Cubic.easeOut',
      onComplete: () => t.setVisible(false),
    });
  }
}
