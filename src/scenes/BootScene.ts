import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { loadGame } from '../storage';
import { ensureEraSprites, preloadSpriteIndex } from '../ui/sprites';
import { FONT_SANS, fontPx, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { useEraTheme } from '../ui/widgets';

const BAR_W = 420;
const BAR_H = 14;

/** Loads shared assets with a progress bar, then hands over to the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    preloadSpriteIndex(this);
  }

  create(): void {
    const era = loadGame().era;
    useEraTheme(this, era);
    // Atlases of the reached era load before the menu; later eras load when reached.
    const loading = ensureEraSprites(this, era, () => this.scene.start('Menu'));
    if (!loading) {
      this.scene.start('Menu');
      return;
    }
    this.showProgress();
  }

  private showProgress(): void {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    this.add.text(cx, cy - 40, 'Lade Grafik …', { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.textMuted }).setOrigin(0.5);
    const bar = this.add.graphics();
    const draw = (progress: number) => {
      bar.clear();
      bar.lineStyle(2, UI.border).strokeRect(cx - BAR_W / 2, cy - BAR_H / 2, BAR_W, BAR_H);
      bar.fillStyle(UI.accent).fillRect(cx - BAR_W / 2 + 3, cy - BAR_H / 2 + 3, (BAR_W - 6) * progress, BAR_H - 6);
    };
    draw(0);
    this.load.on(Phaser.Loader.Events.PROGRESS, draw);
    attachViewport(this, () => undefined);
  }
}
