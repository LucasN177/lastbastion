import Phaser from 'phaser';
import { ERAS } from '../config/eras';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';

/** Placeholder title screen until the game loop exists. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const cx = GAME_WIDTH / 2;

    this.add
      .text(cx, GAME_HEIGHT * 0.3, 'LAST BASTION', {
        fontFamily: 'Georgia, serif',
        fontSize: '72px',
        color: '#c8a165',
      })
      .setOrigin(0.5);

    this.add
      .text(cx, GAME_HEIGHT * 0.3 + 70, 'Verteidige deine Basis durch die Zeitalter', {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#e8dcc4',
      })
      .setOrigin(0.5);

    const spacing = 150;
    const startX = cx - ((ERAS.length - 1) * spacing) / 2;
    ERAS.forEach((era, i) => {
      const x = startX + i * spacing;
      const y = GAME_HEIGHT * 0.65;
      this.add.rectangle(x, y, 120, 8, era.color);
      this.add
        .text(x, y + 20, era.name, { fontFamily: 'sans-serif', fontSize: '14px', color: '#a89880' })
        .setOrigin(0.5, 0);
    });

    this.add
      .text(cx, GAME_HEIGHT * 0.88, 'In Entwicklung', {
        fontFamily: 'sans-serif',
        fontSize: '16px',
        color: '#6b6055',
      })
      .setOrigin(0.5);
  }
}
