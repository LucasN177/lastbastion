import type Phaser from 'phaser';
import type { Enemy } from '../core/game';
import type { EraId } from '../config/eras';
import type { AbilityId, BuildingId, DamageType, EnemyTypeId, ProjectileStyle, TowerTypeId } from '../core/types';
import { SIGNAL } from './theme';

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
    case 'archer': {
      // Wooden platform with a drawn bow.
      g.fillStyle(0x6d4c2a).fillRect(x - 24 * s, y - 24 * s, 48 * s, 48 * s);
      g.fillStyle(0xa0522d).fillRect(x - 19 * s, y - 19 * s, 38 * s, 38 * s);
      g.lineStyle(4 * s, 0x3e2a14);
      g.beginPath();
      g.arc(x - 4 * s, y, 16 * s, -Math.PI / 2.4, Math.PI / 2.4);
      g.strokePath();
      g.lineStyle(1.5 * s, 0xf3ead8).lineBetween(x + 2 * s, y - 14 * s, x + 2 * s, y + 14 * s);
      g.lineStyle(2.5 * s, 0xd7c9a8).lineBetween(x - 12 * s, y, x + 16 * s, y);
      g.fillStyle(0xcd7f32).fillTriangle(x + 16 * s, y - 4 * s, x + 22 * s, y, x + 16 * s, y + 4 * s);
      break;
    }
    case 'catapult': {
      g.fillStyle(0x5d3a1a).fillRect(x - 24 * s, y - 6 * s, 48 * s, 26 * s);
      g.fillStyle(0x3a2a1c).fillCircle(x - 16 * s, y + 20 * s, 6 * s).fillCircle(x + 16 * s, y + 20 * s, 6 * s);
      g.lineStyle(5 * s, 0x8d6236).lineBetween(x - 14 * s, y + 4 * s, x + 14 * s, y - 22 * s);
      g.fillStyle(0x8d6236).fillCircle(x + 14 * s, y - 22 * s, 7 * s);
      g.fillStyle(0x7d7468).fillCircle(x + 14 * s, y - 24 * s, 5 * s);
      g.lineStyle(3 * s, 0xcd7f32).lineBetween(x - 22 * s, y - 6 * s, x + 22 * s, y - 6 * s);
      break;
    }
    case 'crossbow': {
      // Square stone tower with battlements and a crossbow on top.
      g.fillStyle(0x5c5c66).fillRect(x - 25 * s, y - 25 * s, 50 * s, 50 * s);
      g.fillStyle(0x8c8c9c).fillRect(x - 20 * s, y - 20 * s, 40 * s, 40 * s);
      g.fillStyle(0x5c5c66);
      for (const dx of [-20, -4, 12]) g.fillRect(x + dx * s, y - 25 * s, 8 * s, 6 * s);
      g.lineStyle(4 * s, 0x4a2f15).lineBetween(x, y + 12 * s, x, y - 12 * s);
      g.lineStyle(4 * s, 0x3a3a44);
      g.beginPath();
      g.arc(x, y + 6 * s, 14 * s, Math.PI * 1.15, Math.PI * 1.85);
      g.strokePath();
      g.fillStyle(0xbfc5c9).fillTriangle(x - 4 * s, y - 12 * s, x + 4 * s, y - 12 * s, x, y - 20 * s);
      break;
    }
    case 'trebuchet': {
      g.fillStyle(0x4a2f15).fillRect(x - 26 * s, y + 10 * s, 52 * s, 12 * s);
      g.lineStyle(5 * s, 0x6d4c2a);
      g.lineBetween(x - 16 * s, y + 12 * s, x, y - 12 * s);
      g.lineBetween(x + 16 * s, y + 12 * s, x, y - 12 * s);
      g.lineStyle(4 * s, 0x8d6236).lineBetween(x - 24 * s, y - 26 * s, x + 14 * s, y + 2 * s);
      g.fillStyle(0x5c5c66).fillRect(x + 8 * s, y - 2 * s, 14 * s, 14 * s);
      g.lineStyle(2 * s, 0xd7c9a8).lineBetween(x - 24 * s, y - 26 * s, x - 26 * s, y - 12 * s);
      g.fillStyle(0x7d7468).fillCircle(x - 26 * s, y - 10 * s, 5 * s);
      break;
    }
    case 'camp': {
      // Hide tent with crossed clubs.
      g.fillStyle(0x6d4c2a).fillTriangle(x - 26 * s, y + 20 * s, x + 26 * s, y + 20 * s, x, y - 24 * s);
      g.fillStyle(0x9b7a4d).fillTriangle(x - 18 * s, y + 20 * s, x + 18 * s, y + 20 * s, x, y - 14 * s);
      g.fillStyle(0x2b1d10).fillTriangle(x - 7 * s, y + 20 * s, x + 7 * s, y + 20 * s, x, y + 2 * s);
      g.lineStyle(4 * s, 0x5d3a1a);
      g.lineBetween(x - 22 * s, y - 22 * s, x - 8 * s, y - 6 * s);
      g.lineBetween(x + 22 * s, y - 22 * s, x + 8 * s, y - 6 * s);
      break;
    }
    case 'spearmen': {
      g.fillStyle(0xb08850).fillRect(x - 24 * s, y - 14 * s, 48 * s, 36 * s);
      g.fillStyle(0xc9a66b).fillRect(x - 27 * s, y - 20 * s, 54 * s, 8 * s);
      g.fillStyle(0x3a2a1c).fillRect(x - 7 * s, y + 4 * s, 14 * s, 18 * s);
      g.lineStyle(3 * s, 0x8d6236);
      g.lineBetween(x - 18 * s, y - 34 * s, x - 18 * s, y - 20 * s);
      g.lineBetween(x + 18 * s, y - 34 * s, x + 18 * s, y - 20 * s);
      g.fillStyle(0xcd7f32).fillTriangle(x - 21 * s, y - 32 * s, x - 15 * s, y - 32 * s, x - 18 * s, y - 40 * s);
      g.fillTriangle(x + 15 * s, y - 32 * s, x + 21 * s, y - 32 * s, x + 18 * s, y - 40 * s);
      g.fillStyle(0xcd7f32).fillCircle(x, y - 4 * s, 6 * s);
      break;
    }
    case 'knights': {
      g.fillStyle(0x6a665e).fillRect(x - 26 * s, y - 16 * s, 52 * s, 38 * s);
      g.fillStyle(0x8f8a80).fillRect(x - 22 * s, y - 12 * s, 44 * s, 30 * s);
      g.fillStyle(0x6a665e);
      for (const dx of [-26, -12, 2, 16]) g.fillRect(x + dx * s, y - 24 * s, 10 * s, 8 * s);
      g.fillStyle(0x2b1d10).fillRoundedRect(x - 8 * s, y + 2 * s, 16 * s, 20 * s, { tl: 8 * s, tr: 8 * s, bl: 0, br: 0 });
      g.lineStyle(2.5 * s, 0x4a2f15).lineBetween(x + 22 * s, y - 24 * s, x + 22 * s, y - 42 * s);
      g.fillStyle(0xb71c1c).fillTriangle(x + 22 * s, y - 42 * s, x + 36 * s, y - 37 * s, x + 22 * s, y - 32 * s);
      break;
    }
  }
}

/** A soldier of a barracks, centred on (x, y). */
export function drawSoldier(g: Phaser.GameObjects.Graphics, kind: TowerTypeId, x: number, y: number, color: number, hpRatio: number): void {
  const r = 9;
  g.fillStyle(0x000000, 0.25).fillEllipse(x, y + r * 0.8, r * 2.2, r * 0.7);
  g.fillStyle(color).fillCircle(x, y, r);
  g.lineStyle(2, 0x1d3a5f).strokeCircle(x, y, r);
  switch (kind) {
    case 'camp':
      g.lineStyle(3, 0x5d3a1a).lineBetween(x + 5, y + 2, x + 12, y - 10);
      break;
    case 'spearmen':
      g.lineStyle(2, 0xd7c9a8).lineBetween(x + 6, y + 8, x + 12, y - 14);
      g.fillStyle(0x8d6236).fillCircle(x - 6, y + 1, 5);
      break;
    default:
      g.fillStyle(0x8c8c9c).fillRect(x - 5, y - 6, 10, 4);
      g.lineStyle(2, 0xe0e0e0).lineBetween(x + 7, y + 4, x + 13, y - 10);
  }
  if (hpRatio < 1) {
    g.fillStyle(0x000000, 0.7).fillRect(x - 11, y - r - 8, 22, 4);
    g.fillStyle(0x64b5f6).fillRect(x - 10, y - r - 7, 20 * Math.max(0, hpRatio), 2);
  }
}

/** A small banner marking a rally point. */
/** Icons for the round ability buttons, centred on (x, y), about 50 px wide. */
export function drawAbilityIcon(g: Phaser.GameObjects.Graphics, id: AbilityId, x: number, y: number): void {
  switch (id) {
    case 'rockfall':
      g.fillStyle(0x6f6a60).fillCircle(x - 10, y + 8, 11);
      g.fillStyle(0x8a8378).fillCircle(x + 10, y + 4, 13).fillCircle(x - 2, y - 12, 9);
      g.lineStyle(2, 0xd7ccc8, 0.8).lineBetween(x + 18, y - 22, x + 12, y - 12).lineBetween(x - 14, y - 24, x - 8, y - 16);
      break;
    case 'fireArrows':
      for (const dx of [-12, 0, 12]) {
        g.lineStyle(3, 0xa1887f).lineBetween(x + dx - 6, y + 16, x + dx + 6, y - 12);
        g.fillStyle(0xf28c28).fillTriangle(x + dx + 1, y - 10, x + dx + 11, y - 14, x + dx + 8, y - 24);
        g.fillStyle(0xffd54f).fillCircle(x + dx + 7, y - 16, 3);
      }
      break;
    case 'portcullis':
      g.lineStyle(4, 0x9e9e9e);
      for (let i = -2; i <= 2; i++) g.lineBetween(x + i * 9, y - 20, x + i * 9, y + 18);
      for (let i = -1; i <= 1; i++) g.lineBetween(x - 20, y + i * 12, x + 20, y + i * 12);
      g.fillStyle(0x9e9e9e);
      for (let i = -2; i <= 2; i++) g.fillTriangle(x + i * 9 - 3, y + 18, x + i * 9 + 3, y + 18, x + i * 9, y + 24);
      break;
  }
}

export function drawRallyFlag(g: Phaser.GameObjects.Graphics, x: number, y: number, color: number, alpha = 1): void {
  g.lineStyle(2, 0x3a2a1c, alpha).lineBetween(x, y + 6, x, y - 22);
  g.fillStyle(color, alpha).fillTriangle(x, y - 22, x + 14, y - 17, x, y - 12);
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

/** Round-bodied enemies get a dark outline for contrast. */
const OUTLINED = new Set<EnemyTypeId>(['tribesman', 'wolf', 'brute', 'shieldbearer', 'mammoth', 'warrior', 'footman', 'knight']);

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
    case 'warrior':
    case 'footman':
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(enemy.type.id === 'warrior' ? 0xe0a050 : 0x5c5c66).fillCircle(x, y - r * 0.25, r * 0.55);
      g.lineStyle(3, 0xd7c9a8).lineBetween(x + r * 0.6, y + r * 0.6, x + r * 1.3, y - r * 0.9);
      break;
    case 'chariot':
    case 'horseman':
      g.fillStyle(0x3a2a1c).fillCircle(x - r * 0.7, y + r * 0.6, r * 0.35).fillCircle(x + r * 0.7, y + r * 0.6, r * 0.35);
      g.fillStyle(color).fillEllipse(x, y, r * 2.4, r * 1.4);
      g.fillStyle(enemy.type.id === 'chariot' ? 0xcd7f32 : 0x8c8c9c).fillCircle(x - r * 0.2, y - r * 0.5, r * 0.45);
      break;
    case 'knight':
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0x8c8c9c).fillRect(x - r * 0.5, y - r * 0.55, r, r * 0.35);
      g.fillStyle(0xb71c1c).fillRoundedRect(x + r * 0.35, y - r * 0.9, r * 0.7, r * 1.8, 4);
      g.lineStyle(2, 0xf0c674).strokeRoundedRect(x + r * 0.35, y - r * 0.9, r * 0.7, r * 1.8, 4);
      break;
    case 'ram':
      g.fillStyle(0x3a2a1c).fillCircle(x - r * 0.6, y + r * 0.7, r * 0.3).fillCircle(x + r * 0.6, y + r * 0.7, r * 0.3);
      g.fillStyle(color).fillTriangle(x - r * 1.2, y + r * 0.4, x + r * 1.2, y + r * 0.4, x, y - r * 0.9);
      g.lineStyle(6, 0x8d6236).lineBetween(x - r * 0.6, y + r * 0.1, x + r * 1.5, y + r * 0.1);
      g.fillStyle(0x5c5c66).fillCircle(x + r * 1.5, y + r * 0.1, r * 0.25);
      break;
    case 'elephant':
      g.fillStyle(color).fillEllipse(x, y, r * 2.3, r * 1.7);
      g.fillStyle(0x777777).fillCircle(x + r * 0.95, y - r * 0.2, r * 0.55);
      g.fillStyle(0xb71c1c).fillRect(x - r * 0.6, y - r * 0.9, r * 1.1, r * 0.5);
      g.lineStyle(6, 0x777777).lineBetween(x + r * 1.3, y, x + r * 1.5, y + r * 0.7);
      g.lineStyle(4, 0xf3ead8).lineBetween(x + r * 1.1, y + r * 0.2, x + r * 1.6, y + r * 0.1);
      break;
    case 'siegeTower':
      g.fillStyle(0x3a2a1c).fillCircle(x - r * 0.6, y + r * 0.85, r * 0.25).fillCircle(x + r * 0.6, y + r * 0.85, r * 0.25);
      g.fillStyle(color).fillRect(x - r * 0.8, y - r, r * 1.6, r * 1.9);
      g.lineStyle(3, 0x4a2f15);
      for (let i = 1; i < 4; i++) g.lineBetween(x - r * 0.8, y - r + i * r * 0.47, x + r * 0.8, y - r + i * r * 0.47);
      g.fillStyle(0x5d4037);
      for (const dx of [-0.8, -0.2, 0.4]) g.fillRect(x + dx * r, y - r * 1.25, r * 0.4, r * 0.3);
      break;
    default:
      g.fillStyle(color).fillCircle(x, y, r);
  }
  if (OUTLINED.has(enemy.type.id)) g.lineStyle(2, 0x000000, 0.45).strokeCircle(x, y, r);

  if (enemy.hp < enemy.type.hp && !enemy.type.boss) {
    const w = Math.max(24, r * 2 + 6);
    const ratio = Math.max(0, enemy.hp / enemy.type.hp);
    g.fillStyle(0x000000, 0.7).fillRect(x - w / 2, y - r - 12, w, 6);
    g.fillStyle(ratio > 0.5 ? 0x81c784 : ratio > 0.25 ? 0xffd54f : 0xe57373).fillRect(x - w / 2 + 1, y - r - 11, (w - 2) * ratio, 4);
  }
}

/**
 * Art palette for effects and map details. Material colours belong to the
 * art, not to the UI tokens; sprites will replace most of them.
 */
export const ART = {
  dust: 0x9b7a4d,
  pebble: 0x6f6a60,
  rock: 0x8a8378,
  ash: 0xd7ccc8,
  iron: 0x9e9e9e,
  flame: 0xf28c28,
  ember: 0xffd54f,
  soldierDown: 0x90a4ae,
  baseMarker: 0x5d3a1a,
} as const;

/** Particle colours of an impact, by damage type. */
export const IMPACT_COLORS: Record<DamageType, number[]> = {
  blunt: [0x8a8378, 0xb0a898],
  pierce: [0xd7c9a8, 0x9c8b6e],
  fire: [0xffd54f, 0xf28c28, 0xe25822],
};

/** A projectile in flight, pointing at its target. */
export function drawProjectile(
  g: Phaser.GameObjects.Graphics,
  style: ProjectileStyle,
  p: { x: number; y: number; tx: number; ty: number },
): void {
  const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
  switch (style) {
    case 'spear':
      g.lineStyle(3, 0xd7c9a8).lineBetween(p.x - Math.cos(angle) * 22, p.y - Math.sin(angle) * 22, p.x, p.y);
      break;
    case 'fire':
      g.fillStyle(0xe25822, 0.35).fillCircle(p.x, p.y, 11);
      g.fillStyle(0xffd54f).fillCircle(p.x, p.y, 6);
      break;
    case 'arrow':
    case 'bolt': {
      const bolt = style === 'bolt';
      const length = bolt ? 16 : 20;
      g.lineStyle(bolt ? 4 : 2, bolt ? 0x5c5c66 : 0xd7c9a8);
      g.lineBetween(p.x - Math.cos(angle) * length, p.y - Math.sin(angle) * length, p.x, p.y);
      break;
    }
    case 'boulder':
      g.fillStyle(0x000000, 0.25).fillCircle(p.x + 4, p.y + 6, 9);
      g.fillStyle(0x7d7468).fillCircle(p.x, p.y, 9);
      g.fillStyle(0x9c9488).fillCircle(p.x - 3, p.y - 3, 4);
      break;
    default:
      g.fillStyle(0x6f6a60).fillCircle(p.x, p.y, 5);
  }
}

/** Stars for stunned and a flame for burning enemies; `now` in seconds animates them. */
export function drawEnemyStatus(g: Phaser.GameObjects.Graphics, enemy: Enemy, now: number): void {
  const r = enemy.type.radius;
  if (enemy.stunLeft > 0) {
    for (let k = 0; k < 3; k++) {
      const a = now * 5 + (k * Math.PI * 2) / 3;
      g.fillStyle(SIGNAL.stun).fillCircle(enemy.x + Math.cos(a) * r * 0.8, enemy.y - r - 6 + Math.sin(a) * 3, 2.5);
    }
  }
  if (enemy.burn) {
    const flicker = Math.sin(now * 20 + enemy.id) * 3;
    g.fillStyle(SIGNAL.fire, 0.9).fillTriangle(enemy.x - 6, enemy.y - r * 0.3, enemy.x + 6, enemy.y - r * 0.3, enemy.x, enemy.y - r - 8 - flicker);
    g.fillStyle(SIGNAL.stun, 0.9).fillTriangle(enemy.x - 3, enemy.y - r * 0.3, enemy.x + 3, enemy.y - r * 0.3, enemy.x, enemy.y - r - flicker);
  }
}

/** The iron grid of the portcullis ability, `size` wide, centred on (x, y). */
export function drawPortcullis(g: Phaser.GameObjects.Graphics, x: number, y: number, size: number): void {
  g.lineStyle(7, 0x5d5d5d);
  for (let i = 0; i <= 5; i++) {
    const offset = -size / 2 + (size / 5) * i;
    g.lineBetween(x + offset, y - size / 2, x + offset, y + size / 2);
    g.lineBetween(x - size / 2, y + offset, x + size / 2, y + offset);
  }
}

/** The bastion at the end of the route, centred on its gate; looks different in every era. */
export function drawBase(g: Phaser.GameObjects.Graphics, era: EraId): void {
  switch (era) {
    case 'stone':
      g.fillStyle(0x5d3a1a).fillRect(-55, -50, 110, 90);
      g.fillStyle(0x8d6236);
      for (let i = 0; i < 7; i++) g.fillTriangle(-55 + i * 16, -50, -47 + i * 16, -72, -39 + i * 16, -50);
      g.fillStyle(0x2b1d10).fillRect(-16, 4, 32, 36);
      g.fillStyle(0xe25822).fillCircle(30, -20, 6);
      break;
    case 'bronze':
      // Mud-brick walls with a flat-roofed tower.
      g.fillStyle(0xb08850).fillRect(-58, -40, 116, 80);
      g.fillStyle(0xc9a66b).fillRect(-58, -48, 116, 10);
      g.fillStyle(0xb08850).fillRect(10, -80, 40, 42);
      g.fillStyle(0xc9a66b).fillRect(6, -86, 48, 8);
      g.fillStyle(0x3a2a1c).fillRect(-16, 2, 32, 38).fillRect(24, -70, 12, 14);
      g.fillStyle(0xcd7f32).fillRect(-30, -30, 10, 10).fillRect(-50, -30, 10, 10);
      break;
    default:
      // Stone keep with battlements and a banner.
      g.fillStyle(0x6a665e).fillRect(-60, -46, 120, 86);
      g.fillStyle(0x8f8a80).fillRect(-54, -40, 108, 74);
      g.fillStyle(0x6a665e);
      for (let i = 0; i < 6; i++) g.fillRect(-60 + i * 22, -58, 14, 14);
      g.fillStyle(0x2b1d10).fillRoundedRect(-16, 0, 32, 40, { tl: 16, tr: 16, bl: 0, br: 0 });
      g.lineStyle(3, 0x4a2f15).lineBetween(40, -58, 40, -96);
      g.fillStyle(0xb71c1c).fillTriangle(40, -96, 66, -88, 40, -80);
      break;
  }
}

/** Pictures of the bastion buildings (stone-age motifs for now), centred on (x, y). */
export function drawBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade':
      for (let i = 0; i < 7; i++) {
        const px = x - 60 + i * 20;
        g.fillStyle(i % 2 ? 0x8d6236 : 0x7a522c).fillRect(px - 8, y - 30, 16, 60);
        g.fillTriangle(px - 8, y - 30, px + 8, y - 30, px, y - 46);
      }
      g.fillStyle(0x4a2f15).fillRect(x - 70, y - 4, 140, 8);
      break;
    case 'smithy':
      g.fillStyle(0x5d3a1a).fillRect(x - 60, y + 14, 120, 20);
      g.fillStyle(0x6f6a60).fillRect(x - 40, y - 10, 80, 26);
      g.fillStyle(0x8a8378).fillTriangle(x - 40, y - 10, x - 66, y - 10, x - 40, y + 4);
      g.fillStyle(0xe25822).fillCircle(x + 50, y - 24, 10);
      g.fillStyle(0xffd54f).fillCircle(x + 50, y - 26, 5);
      g.lineStyle(6, 0x8d6236).lineBetween(x - 10, y - 46, x + 18, y - 18);
      g.fillStyle(0x6f6a60).fillRect(x - 22, y - 56, 24, 14);
      break;
    case 'barracks':
      // Hide tents around a fire.
      for (const dx of [-44, 44]) {
        g.fillStyle(0x6d4c2a).fillTriangle(x + dx - 28, y + 30, x + dx + 28, y + 30, x + dx, y - 22);
        g.fillStyle(0x2b1d10).fillTriangle(x + dx - 7, y + 30, x + dx + 7, y + 30, x + dx, y + 12);
      }
      g.fillStyle(0x5d3a1a).fillRect(x - 12, y + 24, 24, 6);
      g.fillStyle(0xe25822).fillTriangle(x - 9, y + 24, x + 9, y + 24, x, y + 4);
      g.fillStyle(0xffd54f).fillTriangle(x - 4, y + 24, x + 4, y + 24, x, y + 12);
      g.lineStyle(3, 0x5d3a1a).lineBetween(x - 4, y - 40, x - 4, y - 10);
      g.fillStyle(0x1e88e5).fillTriangle(x - 4, y - 40, x + 18, y - 34, x - 4, y - 28);
      break;
    case 'market':
      g.fillStyle(0xb8862b).fillTriangle(x - 64, y - 4, x + 64, y - 4, x, y - 50);
      g.fillStyle(0x8d6236).fillRect(x - 54, y - 4, 8, 40).fillRect(x + 46, y - 4, 8, 40);
      g.fillStyle(0x5d3a1a).fillRect(x - 50, y + 18, 100, 16);
      g.fillStyle(0xf0c674).fillCircle(x - 20, y + 12, 7).fillCircle(x, y + 10, 7).fillCircle(x + 20, y + 12, 7);
      break;
  }
}
