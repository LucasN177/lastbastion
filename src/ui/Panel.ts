import Phaser from 'phaser';
import { UI } from './theme';

export interface PanelOptions {
  fill?: number;
  /** Fill opacity, 0.96 by default. */
  alpha?: number;
  stroke?: number;
  strokeWidth?: number;
}

/**
 * A framed surface in the style of the active era theme: cards, popups,
 * panels and button backgrounds. Centred on (x, y) like a Rectangle, and
 * changed with the same setFillStyle / setStrokeStyle calls.
 */
export class Panel extends Phaser.GameObjects.Graphics {
  private fillColor: number;
  private panelAlpha: number;
  private strokeColor: number;
  private lineWidth: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly panelWidth: number,
    readonly panelHeight: number,
    options: PanelOptions = {},
  ) {
    super(scene, { x, y });
    this.fillColor = options.fill ?? UI.panel;
    this.panelAlpha = options.alpha ?? 0.96;
    this.strokeColor = options.stroke ?? UI.accent;
    this.lineWidth = options.strokeWidth ?? 3;
    scene.add.existing(this);
    this.redraw();
  }

  setFillStyle(color: number, alpha = this.panelAlpha): this {
    this.fillColor = color;
    this.panelAlpha = alpha;
    return this.redraw();
  }

  setStrokeStyle(width: number, color: number): this {
    this.lineWidth = width;
    this.strokeColor = color;
    return this.redraw();
  }

  private redraw(): this {
    this.clear();
    const w = this.panelWidth;
    const h = this.panelHeight;
    const r = Math.min(UI.radius, w / 4, h / 4);
    if (UI.frame === 'bevel') {
      // Cut corners: the outline itself is an octagon.
      const points = bevelPoints(w, h, bevelCut(w, h));
      this.fillStyle(this.fillColor, this.panelAlpha).fillPoints(points, true);
      this.lineStyle(this.lineWidth, this.strokeColor).strokePoints(points, true);
      drawFrame(this, w, h, this.strokeColor);
      return this;
    }
    this.fillStyle(this.fillColor, this.panelAlpha);
    if (r > 0) this.fillRoundedRect(-w / 2, -h / 2, w, h, r);
    else this.fillRect(-w / 2, -h / 2, w, h);
    this.lineStyle(this.lineWidth, this.strokeColor);
    if (r > 0) this.strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    else this.strokeRect(-w / 2, -h / 2, w, h);
    drawFrame(this, w, h, this.strokeColor);
    return this;
  }
}

/** The era's decoration on top of the plain frame. Small elements get a lighter version. */
function drawFrame(g: Phaser.GameObjects.Graphics, w: number, h: number, color: number): void {
  const small = Math.min(w, h) < 70;
  switch (UI.frame) {
    case 'notched': {
      // Two carved ticks near each corner.
      if (small) return;
      const tick = 7;
      g.lineStyle(2, color, 0.8);
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const x = (sx * w) / 2;
          const y = (sy * h) / 2;
          g.lineBetween(x - sx * 14, y, x - sx * 14, y - sy * tick);
          g.lineBetween(x, y - sy * 14, x - sx * tick, y - sy * 14);
        }
      }
      break;
    }
    case 'double': {
      const inset = small ? 4 : 6;
      const r = Math.max(0, UI.radius - inset / 2);
      g.lineStyle(1, color, 0.6);
      g.strokeRoundedRect(-w / 2 + inset, -h / 2 + inset, w - 2 * inset, h - 2 * inset, r);
      break;
    }
    case 'riveted': {
      // Iron brackets on the corners, each with a rivet.
      const arm = small ? 9 : 16;
      const thick = small ? 3 : 5;
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const x = (sx * w) / 2;
          const y = (sy * h) / 2;
          g.fillStyle(UI.border, 1);
          g.fillRect(sx > 0 ? x - arm : x, sy > 0 ? y - thick : y, arm, thick);
          g.fillRect(sx > 0 ? x - thick : x, sy > 0 ? y - arm : y, thick, arm);
          g.fillStyle(color, 1).fillCircle(x - sx * (thick / 2 + 1), y - sy * (thick / 2 + 1), small ? 1.5 : 2.5);
        }
      }
      break;
    }
    case 'bevel': {
      // A faint second outline just inside, like light caught in the glass edge.
      const inset = small ? 3 : 5;
      const cut = Math.max(2, bevelCut(w, h) - inset / 2);
      g.lineStyle(1, color, small ? 0.35 : 0.5);
      g.strokePoints(bevelPoints(w - 2 * inset, h - 2 * inset, cut), true);
      break;
    }
  }
}

/** How far the corners of a bevelled panel are cut. */
function bevelCut(w: number, h: number): number {
  return Math.min(Math.min(w, h) < 70 ? 7 : 14, w / 4, h / 4);
}

/** The corners of a w × h rectangle centred on (0, 0) with each corner cut by `cut`. */
function bevelPoints(w: number, h: number, cut: number): Phaser.Math.Vector2[] {
  const x = w / 2;
  const y = h / 2;
  const corners: [number, number][] = [
    [-x + cut, -y],
    [x - cut, -y],
    [x, -y + cut],
    [x, y - cut],
    [x - cut, y],
    [-x + cut, y],
    [-x, y - cut],
    [-x, -y + cut],
  ];
  return corners.map(([px, py]) => new Phaser.Math.Vector2(px, py));
}

export function addPanel(scene: Phaser.Scene, x: number, y: number, width: number, height: number, options?: PanelOptions): Panel {
  return new Panel(scene, x, y, width, height, options);
}
