import type Phaser from 'phaser';
import type { TowerTypeId } from '../core/types';

/** Draws a tower icon centred on (x, y). Used on the map and in the build menu. */
export function drawTower(g: Phaser.GameObjects.Graphics, id: TowerTypeId, x: number, y: number, scale = 1): void {
  const s = scale;
  switch (id) {
    case 'slingshot': {
      g.fillStyle(0x7d7468).fillCircle(x, y, 26 * s);
      g.fillStyle(0x9c9488).fillCircle(x - 6 * s, y - 6 * s, 18 * s);
      g.lineStyle(5 * s, 0x5d3a1a);
      g.lineBetween(x, y + 10 * s, x, y - 4 * s);
      g.lineBetween(x, y - 4 * s, x - 10 * s, y - 18 * s);
      g.lineBetween(x, y - 4 * s, x + 10 * s, y - 18 * s);
      g.lineStyle(2 * s, 0xd7c9a8).lineBetween(x - 10 * s, y - 18 * s, x + 10 * s, y - 18 * s);
      break;
    }
    case 'spear': {
      g.fillStyle(0x5d3a1a).fillRect(x - 24 * s, y - 24 * s, 48 * s, 48 * s);
      g.fillStyle(0x8d6236).fillRect(x - 19 * s, y - 19 * s, 38 * s, 38 * s);
      g.lineStyle(2 * s, 0x5d3a1a);
      for (let i = -1; i <= 1; i++) g.lineBetween(x - 19 * s, y + i * 10 * s, x + 19 * s, y + i * 10 * s);
      g.lineStyle(4 * s, 0xd7c9a8).lineBetween(x - 14 * s, y + 14 * s, x + 14 * s, y - 14 * s);
      g.fillStyle(0xbfc5c9).fillTriangle(x + 14 * s, y - 14 * s, x + 6 * s, y - 12 * s, x + 12 * s, y - 6 * s);
      break;
    }
  }
}
