import Phaser from 'phaser';
import { music } from '../audio/music';
import type { EraId } from '../config/eras';
import type { Stars } from '../core/campaign';
import { addSpriteImage, findIcon } from './sprites';
import { applyUiTheme, FONT_SANS, SCRIM, SIGNAL, themeForEra, TYPE, UI } from './theme';

/**
 * Switches the UI to the theme of an era. Call first in create(), before any
 * UI is built: widgets read the theme when they are drawn.
 */
export function useEraTheme(scene: Phaser.Scene, era: EraId): void {
  applyUiTheme(themeForEra(era));
  music.play(era);
  scene.cameras.main.setBackgroundColor(UI.bg);
}

/** A coin icon with an amount next to it. Origin is the icon centre. */
export class CoinLabel extends Phaser.GameObjects.Container {
  private readonly label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number, fontSize: number = TYPE.h3) {
    super(scene, x, y);
    const r = fontSize * 0.47;
    // The coin sprite is made for TYPE.h3 (26 px); other sizes scale it.
    const sprite = findIcon(scene, 'coin');
    const icon = sprite ? addSpriteImage(scene, sprite, 0, 0, fontSize / TYPE.h3) : scene.add.circle(0, 0, r, SIGNAL.coin).setStrokeStyle(3, SIGNAL.coinEdge);
    this.label = scene.add
      .text(r + 10, 0, '', { fontFamily: FONT_SANS, fontSize: `${fontSize}px`, color: UI.text })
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

/** Three stars, the first `stars` earned, centred on (x, y); text stars until the icons are loaded. */
export function addStars(scene: Phaser.Scene, x: number, y: number, stars: Stars): Phaser.GameObjects.GameObject[] {
  const full = findIcon(scene, 'star');
  const empty = findIcon(scene, 'starEmpty');
  if (!full || !empty) {
    return [scene.add.text(x, y, starsText(stars), { fontFamily: FONT_SANS, fontSize: `${TYPE.h2}px`, color: UI.textAccent }).setOrigin(0.5)];
  }
  return [0, 1, 2].map((i) => addSpriteImage(scene, i < stars ? full : empty, x + (i - 1) * 40, y));
}

export function addTitle(scene: Phaser.Scene, x: number, y: number, text: string, size: number = TYPE.h1): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: UI.fontTitle, fontSize: `${size}px`, color: UI.textAccent }).setOrigin(0.5);
}

/** A large invisible area that swallows taps behind an overlay. */
export function addBlocker(scene: Phaser.Scene, alpha = 0.6): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(640, 360, 10000, 10000, SCRIM, alpha).setInteractive();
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
