import Phaser from 'phaser';
import { BaseScene } from './scenes/BaseScene';
import { BootScene } from './scenes/BootScene';
import { ResearchScene } from './scenes/ResearchScene';
import { GameScene } from './scenes/GameScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { MenuScene } from './scenes/MenuScene';
import { registerPwa } from './pwa';
import { sfx } from './audio/sfx';
import { css, UI } from './ui/theme';
import { installViewport } from './ui/viewport';

const parent = document.getElementById('game')!;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent,
  // The real size is set by installViewport: canvas pixels match the device, the world is scaled by the camera.
  width: parent.clientWidth || 1280,
  height: parent.clientHeight || 720,
  backgroundColor: css(UI.bg),
  scale: {
    mode: Phaser.Scale.NONE,
  },
  input: { activePointers: 2 },
  scene: [BootScene, MenuScene, LevelSelectScene, BaseScene, ResearchScene, GameScene],
});

installViewport(game, parent);
registerPwa();

// Browsers only allow audio after a user gesture; resume it on every tap (iOS may suspend it again).
window.addEventListener('pointerdown', () => sfx.unlock(), { capture: true });

// Handy for debugging in the browser console during development.
if (import.meta.env.DEV) Object.assign(window, { game });
