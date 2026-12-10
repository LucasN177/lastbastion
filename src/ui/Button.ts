import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { Panel } from './Panel';
import { FONT_SANS, MIN_TOUCH, TYPE, UI } from './theme';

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
  private readonly bg: Panel;
  private readonly text: Phaser.GameObjects.Text;
  private enabled = true;
  private toggled = false;

  constructor(scene: Phaser.Scene, options: ButtonOptions) {
    super(scene, options.x, options.y);
    const { width, height } = options;

    this.bg = new Panel(scene, 0, 0, width, height, { alpha: 1 });
    this.text = scene.add
      .text(0, 0, options.label, { fontFamily: FONT_SANS, fontSize: `${options.fontSize ?? TYPE.body}px`, color: UI.text, align: 'center' })
      .setOrigin(0.5);
    const hit = scene.add
      .zone(0, 0, Math.max(width, MIN_TOUCH), Math.max(height, MIN_TOUCH))
      .setInteractive({ useHandCursor: true });

    hit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      if (!this.enabled) return;
      this.bg.setFillStyle(UI.panelRaised);
    });
    hit.on('pointerup', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.bg.setFillStyle(this.fill);
      if (!this.enabled) {
        sfx.play('deny');
        return;
      }
      sfx.play('click');
      options.onPress();
    });
    hit.on('pointerout', () => this.bg.setFillStyle(this.fill));

    this.add([this.bg, this.text, hit]);
    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.text.setText(label);
    return this;
  }

  /** Shows the button as switched on (a switch like the auto mode) or off. */
  setToggled(toggled: boolean): this {
    this.toggled = toggled;
    this.bg.setFillStyle(this.fill);
    this.text.setColor(toggled ? UI.textAccent : UI.text);
    return this;
  }

  private get fill(): number {
    return this.toggled ? UI.accentDim : UI.panel;
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.setAlpha(enabled ? 1 : 0.4);
    return this;
  }
}
