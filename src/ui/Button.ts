import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { COLORS, FONT_SANS, MIN_TOUCH } from './theme';

export interface ButtonOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  fontSize?: number;
  onPress: () => void;
}

/**
 * A rectangular button that works with mouse and touch. The hit area is never
 * smaller than MIN_TOUCH, even if the visible button is.
 */
export class Button extends Phaser.GameObjects.Container {
  private readonly bg: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.Text;
  private enabled = true;

  constructor(scene: Phaser.Scene, options: ButtonOptions) {
    super(scene, options.x, options.y);
    const { width, height } = options;

    this.bg = scene.add.rectangle(0, 0, width, height, COLORS.panel).setStrokeStyle(3, COLORS.gold);
    this.text = scene.add
      .text(0, 0, options.label, { fontFamily: FONT_SANS, fontSize: `${options.fontSize ?? 26}px`, color: COLORS.text, align: 'center' })
      .setOrigin(0.5);
    const hit = scene.add
      .zone(0, 0, Math.max(width, MIN_TOUCH), Math.max(height, MIN_TOUCH))
      .setInteractive({ useHandCursor: true });

    hit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      if (!this.enabled) return;
      this.bg.setFillStyle(COLORS.panelBorder);
    });
    hit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.bg.setFillStyle(COLORS.panel);
      if (!this.enabled) {
        sfx.play('deny');
        return;
      }
      sfx.play('click');
      options.onPress();
    });
    hit.on('pointerout', () => this.bg.setFillStyle(COLORS.panel));

    this.add([this.bg, this.text, hit]);
    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.text.setText(label);
    return this;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.4);
    return this;
  }
}
