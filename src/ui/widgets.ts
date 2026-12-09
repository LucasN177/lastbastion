import Phaser from 'phaser';
import type { Stars } from '../core/campaign';
import { COLORS, FONT_SANS, FONT_SERIF } from './theme';

/** A coin icon with an amount next to it. Origin is the icon centre. */
export class CoinLabel extends Phaser.GameObjects.Container {
  private readonly label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, fontSize = 30) {
    super(scene, x, y);
    const r = fontSize * 0.47;
    const icon = scene.add.circle(0, 0, r, 0xf0c674).setStrokeStyle(3, 0xb8862b);
    this.label = scene.add
      .text(r + 10, 0, '', { fontFamily: FONT_SANS, fontSize: `${fontSize}px`, color: COLORS.text })
      .setOrigin(0, 0.5);
    this.add([icon, this.label]);
    scene.add.existing(this);
  }

  setAmount(amount: number): this {
    this.label.setText(String(amount));
    return this;
  }

  get labelWidth(): number {
    return this.label.x + this.label.width;
  }
}

export function starsText(stars: Stars): string {
  return '★'.repeat(stars) + '☆'.repeat(3 - stars);
}

export function addTitle(scene: Phaser.Scene, x: number, y: number, text: string, size = 56): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: FONT_SERIF, fontSize: `${size}px`, color: COLORS.textGold }).setOrigin(0.5);
}

/** A large invisible area that swallows taps behind an overlay. */
export function addBlocker(scene: Phaser.Scene, alpha = 0.6): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(640, 360, 10000, 10000, 0x000000, alpha).setInteractive();
}

/**
 * On touch devices, go fullscreen and lock landscape where the browser allows it.
 * Must run inside a user gesture. Installed PWAs are already fullscreen.
 */
export function enterImmersiveMode(): void {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const standalone = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (!isTouch || standalone || document.fullscreenElement) return;
  const root = document.documentElement;
  if (!root.requestFullscreen) return;
  root
    .requestFullscreen({ navigationUI: 'hide' })
    .then(() => {
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      return orientation.lock?.('landscape');
    })
    .catch(() => undefined);
}
