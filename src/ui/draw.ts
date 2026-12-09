import type Phaser from 'phaser';
import type { Enemy } from '../core/game';
import type { TowerTypeId } from '../core/types';

/** Draws a tower icon centred on (x, y). Used on the map and in menus. */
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
    case 'fire': {
      g.fillStyle(0x5f5a52).fillCircle(x, y, 26 * s);
      g.fillStyle(0x3a2a1c).fillCircle(x, y, 18 * s);
      g.fillStyle(0xe25822).fillTriangle(x - 14 * s, y + 6 * s, x - 4 * s, y - 22 * s, x + 4 * s, y + 6 * s);
      g.fillStyle(0xf28c28).fillTriangle(x - 6 * s, y + 8 * s, x + 6 * s, y - 26 * s, x + 14 * s, y + 8 * s);
      g.fillStyle(0xffd54f).fillTriangle(x - 6 * s, y + 8 * s, x + 2 * s, y - 10 * s, x + 8 * s, y + 8 * s);
      break;
    }
  }
}

/** Small gold pips under a tower showing its level (1–3). */
export function drawLevelPips(g: Phaser.GameObjects.Graphics, x: number, y: number, level: number, max: number): void {
  const spacing = 12;
  const start = x - ((max - 1) * spacing) / 2;
  for (let i = 0; i < max; i++) {
    g.fillStyle(0x000000, 0.6).fillCircle(start + i * spacing, y, 5);
    if (i <= level) g.fillStyle(0xf0c674).fillCircle(start + i * spacing, y, 3.5);
  }
}

export function drawEnemy(g: Phaser.GameObjects.Graphics, enemy: Enemy): void {
  const { x, y } = enemy;
  const r = enemy.type.radius;
  const color = enemy.type.color;
  g.fillStyle(0x000000, 0.25).fillEllipse(x, y + r * 0.8, r * 2.2, r * 0.7);

  switch (enemy.type.id) {
    case 'wolf':
      g.fillStyle(color).fillEllipse(x, y, r * 2.4, r * 1.5);
      g.fillStyle(0x6e6e6e).fillTriangle(x + r * 0.6, y - r * 0.6, x + r * 1.0, y - r * 1.3, x + r * 1.2, y - r * 0.4);
      break;
    case 'rats':
      g.lineStyle(2, 0x8a7a6a).lineBetween(x - r, y, x - r * 2, y + r * 0.6);
      g.fillStyle(color).fillEllipse(x, y, r * 2.2, r * 1.4);
      break;
    case 'shieldbearer':
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0x6d5a3a).fillRoundedRect(x + r * 0.3, y - r * 1.1, r * 0.8, r * 2.2, 4);
      g.lineStyle(2, 0x3a2a1c).strokeRoundedRect(x + r * 0.3, y - r * 1.1, r * 0.8, r * 2.2, 4);
      break;
    case 'mammoth':
      g.fillStyle(color).fillEllipse(x, y, r * 2.3, r * 1.8);
      g.fillStyle(0x5e3820).fillCircle(x + r * 0.9, y - r * 0.2, r * 0.6);
      g.lineStyle(5, 0xf3ead8);
      g.beginPath();
      g.arc(x + r * 1.3, y + r * 0.1, r * 0.55, Math.PI * 0.6, Math.PI * 1.6, true);
      g.strokePath();
      break;
    default:
      g.fillStyle(color).fillCircle(x, y, r);
  }
  if (enemy.type.id !== 'rats') g.lineStyle(2, 0x000000, 0.45).strokeCircle(x, y, r);

  if (enemy.hp < enemy.type.hp && !enemy.type.boss) {
    const w = Math.max(24, r * 2 + 6);
    const ratio = Math.max(0, enemy.hp / enemy.type.hp);
    g.fillStyle(0x000000, 0.7).fillRect(x - w / 2, y - r - 12, w, 6);
    g.fillStyle(ratio > 0.5 ? 0x81c784 : ratio > 0.25 ? 0xffd54f : 0xe57373).fillRect(x - w / 2 + 1, y - r - 11, (w - 2) * ratio, 4);
  }
}
