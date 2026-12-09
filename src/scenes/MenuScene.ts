import Phaser from 'phaser';
import { ERAS } from '../config/eras';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { Button } from '../ui/Button';
import { COLORS, FONT_SANS, FONT_SERIF } from '../ui/theme';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    this.add
      .text(cx, GAME_HEIGHT * 0.24, 'LAST BASTION', { fontFamily: FONT_SERIF, fontSize: '80px', color: '#c8a165' })
      .setOrigin(0.5);
    this.add
      .text(cx, GAME_HEIGHT * 0.24 + 74, 'Verteidige deine Basis durch die Zeitalter', {
        fontFamily: FONT_SERIF,
        fontSize: '28px',
        color: COLORS.text,
      })
      .setOrigin(0.5);
    this.add
      .text(cx, GAME_HEIGHT * 0.24 + 118, 'by Lucas Nagelsmann', {
        fontFamily: FONT_SERIF,
        fontSize: '22px',
        fontStyle: 'italic',
        color: COLORS.textMuted,
      })
      .setOrigin(0.5);

    new Button(this, {
      x: cx,
      y: GAME_HEIGHT * 0.58,
      width: 300,
      height: 84,
      label: 'Spielen',
      fontSize: 36,
      onPress: () => {
        enterImmersiveMode(this);
        this.scene.start('Game');
      },
    });

    const spacing = 160;
    const startX = cx - ((ERAS.length - 1) * spacing) / 2;
    ERAS.forEach((era, i) => {
      const x = startX + i * spacing;
      const y = GAME_HEIGHT * 0.78;
      this.add.rectangle(x, y, 130, 8, era.color).setAlpha(i === 0 ? 1 : 0.35);
      this.add
        .text(x, y + 20, era.name, { fontFamily: FONT_SANS, fontSize: '18px', color: i === 0 ? COLORS.text : COLORS.textMuted })
        .setOrigin(0.5, 0);
    });
  }
}

/**
 * On touch devices, go fullscreen and lock landscape where the browser allows it.
 * Must run inside a user gesture. Installed PWAs are already fullscreen.
 */
function enterImmersiveMode(scene: Phaser.Scene): void {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const standalone = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  if (!isTouch || standalone || scene.scale.isFullscreen || !scene.scale.fullscreen.available) return;
  scene.scale.startFullscreen();
  const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  orientation.lock?.('landscape').catch(() => undefined);
}
