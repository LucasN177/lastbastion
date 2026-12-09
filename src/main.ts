import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config/game';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { registerPwa } from './pwa';
import { sfx } from './audio/sfx';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#14110f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  input: { activePointers: 2 },
  scene: [BootScene, MenuScene, GameScene],
});

registerPwa();

// Browsers only allow audio after a user gesture; resume it on every tap (iOS may suspend it again).
window.addEventListener('pointerdown', () => sfx.unlock(), { capture: true });

// Handy for debugging in the browser console during development.
if (import.meta.env.DEV) Object.assign(window, { game });
