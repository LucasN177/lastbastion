import Phaser from 'phaser';
import { loadGame } from '../storage';
import { ensureEraSprites, preloadSpriteIndex } from '../ui/sprites';

/** Loads shared assets, then hands over to the menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    preloadSpriteIndex(this);
  }

  create(): void {
    // Atlases of the reached era load before the menu; later eras load when reached.
    if (!ensureEraSprites(this, loadGame().era, () => this.scene.start('Menu'))) this.scene.start('Menu');
  }
}
