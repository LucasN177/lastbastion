import Phaser from 'phaser';
import { BaseScene } from './scenes/BaseScene';
import { BootScene } from './scenes/BootScene';
import { ResearchScene } from './scenes/ResearchScene';
import { GameScene } from './scenes/GameScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { MenuScene } from './scenes/MenuScene';
import { SettingsScene } from './scenes/SettingsScene';
import { registerPwa } from './pwa';
import { music } from './audio/music';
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
  scene: [BootScene, MenuScene, LevelSelectScene, BaseScene, ResearchScene, GameScene, SettingsScene],
});

installViewport(game, parent);
registerPwa();

// Browsers only allow audio after a user gesture; resume it on every tap (iOS may suspend it again).
window.addEventListener(
  'pointerdown',
  () => {
    sfx.unlock();
    music.start();
  },
  { capture: true },
);
// No music while the app is in the background.
document.addEventListener('visibilitychange', () => (document.hidden ? music.stop() : music.start()));

// Handy for debugging in the browser console during development.
if (import.meta.env.DEV) Object.assign(window, { game });
