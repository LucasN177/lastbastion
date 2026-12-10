import type Phaser from 'phaser';
import type { Enemy } from '../core/game';
import { ERAS, type EraId } from '../config/eras';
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
    case 'musket': {
      // Brick redoubt with three musket barrels over the parapet.
      g.fillStyle(0x6e3b2a).fillRect(x - 25 * s, y - 22 * s, 50 * s, 46 * s);
      g.fillStyle(0x9a5a3e).fillRect(x - 20 * s, y - 17 * s, 40 * s, 36 * s);
      g.lineStyle(1.5 * s, 0x6e3b2a);
      for (let i = -1; i <= 2; i++) g.lineBetween(x - 20 * s, y + i * 9 * s - 4 * s, x + 20 * s, y + i * 9 * s - 4 * s);
      g.fillStyle(0x2f4a7a).fillRect(x - 25 * s, y - 28 * s, 50 * s, 8 * s);
      g.lineStyle(3 * s, 0x2b2b2b);
      for (const dx of [-12, 0, 12]) g.lineBetween(x + dx * s, y - 26 * s, x + (dx + 8) * s, y - 40 * s);
      g.fillStyle(0xc9a24a).fillCircle(x, y + 4 * s, 5 * s);
      break;
    }
    case 'cannon': {
      // Bronze-banded iron barrel on a wooden carriage.
      g.fillStyle(0x5d3a1a).fillRect(x - 22 * s, y + 2 * s, 44 * s, 14 * s);
      g.fillStyle(0x3a2a1c).fillCircle(x - 14 * s, y + 18 * s, 9 * s).fillCircle(x + 14 * s, y + 18 * s, 9 * s);
      g.fillStyle(0x8d6236).fillCircle(x - 14 * s, y + 18 * s, 4 * s).fillCircle(x + 14 * s, y + 18 * s, 4 * s);
      g.lineStyle(13 * s, 0x3c3c3c).lineBetween(x - 16 * s, y + 4 * s, x + 20 * s, y - 20 * s);
      g.lineStyle(3 * s, 0xc9a24a).lineBetween(x - 10 * s, y + 7 * s, x - 4 * s, y - 3 * s);
      g.fillStyle(0x111111).fillCircle(x + 21 * s, y - 21 * s, 5 * s);
      break;
    }
    case 'gatling': {
      // A cluster of barrels on a steel tripod.
      g.fillStyle(0x4a4d52).fillRect(x - 24 * s, y - 24 * s, 48 * s, 48 * s);
      g.fillStyle(0x6e737a).fillRect(x - 19 * s, y - 19 * s, 38 * s, 38 * s);
      g.fillStyle(0x4a4d52);
      for (const [dx, dy] of [[-19, -19], [15, -19], [-19, 15], [15, 15]] as const) g.fillCircle(x + (dx + 2) * s, y + (dy + 2) * s, 2.5 * s);
      g.lineStyle(4 * s, 0x2b2b2b);
      for (const dy of [-6, 0, 6]) g.lineBetween(x - 8 * s, y + dy * s, x + 24 * s, y + (dy - 10) * s);
      g.fillStyle(0xc8783e).fillCircle(x - 10 * s, y, 7 * s);
      g.lineStyle(2.5 * s, 0x2b2b2b).lineBetween(x - 10 * s, y, x - 18 * s, y + 10 * s);
      break;
    }
    case 'howitzer': {
      // Steel gun with a shield, barrel raised high.
      g.fillStyle(0x3a2a1c).fillCircle(x - 16 * s, y + 16 * s, 10 * s).fillCircle(x + 16 * s, y + 16 * s, 10 * s);
      g.fillStyle(0x6b6a45).fillRect(x - 24 * s, y - 2 * s, 48 * s, 18 * s);
      g.lineStyle(11 * s, 0x55553a).lineBetween(x - 6 * s, y, x + 16 * s, y - 32 * s);
      g.fillStyle(0x7d7c55).fillRect(x - 22 * s, y - 16 * s, 20 * s, 18 * s);
      g.fillStyle(0x111111).fillCircle(x + 17 * s, y - 33 * s, 4 * s);
      g.lineStyle(2 * s, 0x2b2b2b).strokeRect(x - 24 * s, y - 2 * s, 48 * s, 18 * s);
      break;
    }
    case 'sniper': {
      // Concrete watchtower with a camouflage net and a long scoped rifle.
      g.fillStyle(0x6e6e68).fillRect(x - 22 * s, y - 10 * s, 44 * s, 34 * s);
      g.fillStyle(0x8a8a82).fillRect(x - 18 * s, y - 6 * s, 36 * s, 26 * s);
      g.fillStyle(0x2b2b2b).fillRect(x - 12 * s, y - 2 * s, 24 * s, 6 * s);
      g.fillStyle(0x4c5a3a).fillTriangle(x - 28 * s, y - 8 * s, x + 28 * s, y - 8 * s, x, y - 30 * s);
      g.fillStyle(0x6f7d52);
      for (const [dx, dy] of [[-14, -12], [4, -18], [12, -11], [-4, -22]] as const) g.fillCircle(x + dx * s, y + dy * s, 4 * s);
      g.lineStyle(3 * s, 0x1f1f1f).lineBetween(x - 6 * s, y - 6 * s, x + 30 * s, y - 20 * s);
      g.fillStyle(0x1f1f1f).fillRect(x + 4 * s, y - 16 * s, 10 * s, 4 * s);
      break;
    }
    case 'rocket': {
      // Truck-mounted launcher: a box of tubes raised on a turntable.
      g.fillStyle(0x2b2b2b).fillCircle(x - 16 * s, y + 18 * s, 7 * s).fillCircle(x + 16 * s, y + 18 * s, 7 * s);
      g.fillStyle(0x5b6346).fillRect(x - 26 * s, y + 2 * s, 52 * s, 14 * s);
      g.fillStyle(0x45493a).fillRect(x - 8 * s, y - 4 * s, 16 * s, 8 * s);
      g.fillStyle(0x6f7a55).fillRect(x - 18 * s, y - 28 * s, 34 * s, 24 * s);
      g.fillStyle(0x1f1f1f);
      for (const dx of [-12, -2, 8]) for (const dy of [-22, -12]) g.fillCircle(x + (dx + 2) * s, y + (dy + 2) * s, 3.5 * s);
      g.fillStyle(0xd84315).fillTriangle(x + 16 * s, y - 26 * s, x + 26 * s, y - 22 * s, x + 16 * s, y - 18 * s);
      break;
    }
    case 'laser': {
      // An alloy pylon with a glowing lens on a turret ring.
      g.fillStyle(0x3a4450).fillCircle(x, y + 4 * s, 24 * s);
      g.fillStyle(0x8a96a3).fillCircle(x, y + 4 * s, 18 * s);
      g.lineStyle(2 * s, 0x2ad4ff, 0.8).strokeCircle(x, y + 4 * s, 18 * s);
      g.fillStyle(0xc8d2dc).fillRoundedRect(x - 7 * s, y - 30 * s, 14 * s, 34 * s, 5 * s);
      g.fillStyle(0x2ad4ff, 0.35).fillCircle(x, y - 28 * s, 11 * s);
      g.fillStyle(0x9ff0ff).fillCircle(x, y - 28 * s, 6 * s);
      g.fillStyle(0xffffff).fillCircle(x - 2 * s, y - 30 * s, 2 * s);
      break;
    }
    case 'railgun': {
      // Two long rails on a heavy mount, charged blue at the muzzle.
      g.fillStyle(0x3a4450).fillRect(x - 24 * s, y + 4 * s, 48 * s, 18 * s);
      g.fillStyle(0x5a6672).fillRoundedRect(x - 16 * s, y - 8 * s, 30 * s, 16 * s, 4 * s);
      g.lineStyle(5 * s, 0x8a96a3);
      g.lineBetween(x - 10 * s, y - 6 * s, x + 26 * s, y - 32 * s);
      g.lineBetween(x - 4 * s, y + 2 * s, x + 30 * s, y - 24 * s);
      g.lineStyle(2 * s, 0x2ad4ff, 0.9);
      for (const t of [0.35, 0.6, 0.85]) g.lineBetween(x + (-10 + 36 * t) * s, y + (-6 - 26 * t) * s, x + (-4 + 34 * t) * s, y + (2 - 26 * t) * s);
      g.fillStyle(0x9ff0ff).fillCircle(x + 29 * s, y - 29 * s, 3.5 * s);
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
    case 'landsknechte': {
      // Striped tent with crossed pikes.
      for (let i = 0; i < 4; i++) {
        g.fillStyle(i % 2 ? 0xd9a441 : 0xb5523b);
        g.fillTriangle(x - 26 * s + i * 13 * s, y + 20 * s, x - 13 * s + i * 13 * s, y + 20 * s, x, y - 24 * s);
      }
      g.fillStyle(0x2b1d10).fillTriangle(x - 7 * s, y + 20 * s, x + 7 * s, y + 20 * s, x, y + 2 * s);
      g.lineStyle(3 * s, 0x5d3a1a);
      g.lineBetween(x - 28 * s, y + 14 * s, x + 14 * s, y - 40 * s);
      g.lineBetween(x + 28 * s, y + 14 * s, x - 14 * s, y - 40 * s);
      g.fillStyle(0xbfc5c9).fillTriangle(x + 12 * s, y - 38 * s, x + 18 * s, y - 42 * s, x + 14 * s, y - 46 * s);
      g.fillTriangle(x - 12 * s, y - 38 * s, x - 18 * s, y - 42 * s, x - 14 * s, y - 46 * s);
      break;
    }
    case 'riflemen': {
      // Sandbagged trench with rifles leaning on it.
      g.fillStyle(0x4a3a28).fillRect(x - 26 * s, y + 2 * s, 52 * s, 20 * s);
      g.fillStyle(0xb8a77a);
      for (let i = 0; i < 4; i++) g.fillEllipse(x - 19 * s + i * 13 * s, y - 2 * s, 14 * s, 9 * s);
      for (let i = 0; i < 3; i++) g.fillEllipse(x - 13 * s + i * 13 * s, y - 10 * s, 14 * s, 9 * s);
      g.lineStyle(1.5 * s, 0x8a7a54);
      for (let i = 0; i < 4; i++) g.strokeEllipse(x - 19 * s + i * 13 * s, y - 2 * s, 14 * s, 9 * s);
      g.lineStyle(3 * s, 0x3a2a1c);
      for (const dx of [-12, 4, 18]) g.lineBetween(x + dx * s, y - 12 * s, x + (dx + 6) * s, y - 32 * s);
      g.lineStyle(2.5 * s, 0x4a3220).lineBetween(x - 22 * s, y - 14 * s, x - 22 * s, y - 40 * s);
      g.fillStyle(0x1e88e5).fillRect(x - 22 * s, y - 40 * s, 16 * s, 10 * s);
      break;
    }
    case 'commandos': {
      // Camouflaged command post: a tent behind a sandbag wall, with a radio mast.
      g.fillStyle(0x4c5a3a).fillTriangle(x - 26 * s, y + 6 * s, x + 26 * s, y + 6 * s, x, y - 24 * s);
      g.fillStyle(0x6f7d52).fillTriangle(x - 16 * s, y + 6 * s, x + 4 * s, y + 6 * s, x - 6 * s, y - 12 * s);
      g.fillStyle(0xb8a77a);
      for (let i = 0; i < 4; i++) g.fillEllipse(x - 19 * s + i * 13 * s, y + 12 * s, 14 * s, 9 * s);
      g.lineStyle(1.5 * s, 0x8a7a54);
      for (let i = 0; i < 4; i++) g.strokeEllipse(x - 19 * s + i * 13 * s, y + 12 * s, 14 * s, 9 * s);
      g.lineStyle(2 * s, 0x2b2b2b).lineBetween(x + 20 * s, y + 4 * s, x + 20 * s, y - 40 * s);
      g.lineBetween(x + 14 * s, y - 32 * s, x + 26 * s, y - 32 * s);
      g.fillStyle(0x1e88e5).fillRect(x + 20 * s, y - 40 * s, 14 * s, 8 * s);
      break;
    }
    case 'mechs': {
      // A hangar with a lit door and a mech head peeking over the roof.
      g.fillStyle(0x3a4450).fillRoundedRect(x - 26 * s, y - 14 * s, 52 * s, 36 * s, { tl: 18 * s, tr: 18 * s, bl: 0, br: 0 });
      g.fillStyle(0x8a96a3).fillRoundedRect(x - 12 * s, y - 34 * s, 24 * s, 18 * s, 6 * s);
      g.fillStyle(0x2ad4ff).fillRect(x - 7 * s, y - 28 * s, 14 * s, 4 * s);
      g.fillStyle(0x9ff0ff, 0.85).fillRect(x - 12 * s, y + 2 * s, 24 * s, 20 * s);
      g.lineStyle(2 * s, 0x3a4450);
      for (const dy of [7, 12, 17]) g.lineBetween(x - 12 * s, y + dy * s, x + 12 * s, y + dy * s);
      g.fillStyle(0x1e88e5).fillRect(x + 16 * s, y - 12 * s, 8 * s, 6 * s);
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
    case 'landsknechte':
      g.fillStyle(0xb5523b).fillEllipse(x, y - r * 0.7, r * 1.8, r * 0.6);
      g.lineStyle(2, 0x8d6236).lineBetween(x + 5, y + 9, x + 14, y - 20);
      break;
    case 'riflemen':
      g.fillStyle(0x55553a).fillEllipse(x, y - r * 0.5, r * 1.6, r * 0.8);
      g.lineStyle(2.5, 0x3a2a1c).lineBetween(x + 4, y + 6, x + 13, y - 8);
      break;
    case 'mechs':
      // A square visor and an arm cannon.
      g.fillStyle(0x5a6672).fillRect(x - 6, y - 7, 12, 8);
      g.fillStyle(0x2ad4ff).fillRect(x - 4, y - 5, 8, 2);
      g.lineStyle(4, 0x3a4450).lineBetween(x + 5, y + 4, x + 14, y - 2);
      break;
    case 'commandos':
      // Helmet with goggles and a carbine.
      g.fillStyle(0x4c5a3a).fillEllipse(x, y - r * 0.45, r * 1.7, r * 0.9);
      g.fillStyle(0x2b2b2b).fillRect(x - 5, y - 3, 10, 3);
      g.lineStyle(3, 0x1f1f1f).lineBetween(x + 3, y + 6, x + 13, y - 6);
      break;
    default:
      g.fillStyle(0x8c8c9c).fillRect(x - 5, y - 6, 10, 4);
      g.lineStyle(2, 0xe0e0e0).lineBetween(x + 7, y + 4, x + 13, y - 10);
  }
  drawSoldierHealth(g, x, y, hpRatio);
}

/** The small health bar above a wounded soldier. */
export function drawSoldierHealth(g: Phaser.GameObjects.Graphics, x: number, y: number, hpRatio: number): void {
  if (hpRatio >= 1) return;
  g.fillStyle(SIGNAL.shadow, 0.7).fillRect(x - 11, y - 17, 22, 4);
  g.fillStyle(SIGNAL.team).fillRect(x - 10, y - 16, 20 * Math.max(0, hpRatio), 2);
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
    case 'powderKeg':
      // A barrel with a lit fuse.
      g.fillStyle(0x8d6236).fillRoundedRect(x - 15, y - 14, 30, 34, 8);
      g.lineStyle(3, 0x3c3c3c).lineBetween(x - 15, y - 6, x + 15, y - 6).lineBetween(x - 15, y + 12, x + 15, y + 12);
      g.lineStyle(2, 0xd7c9a8).lineBetween(x + 4, y - 14, x + 12, y - 24);
      g.fillStyle(0xffd54f).fillCircle(x + 13, y - 25, 4);
      g.fillStyle(0xf28c28).fillCircle(x + 13, y - 25, 2);
      break;
    case 'shrapnel':
      // A shell bursting into splinters.
      g.fillStyle(0x6b6a45).fillRoundedRect(x - 6, y - 4, 12, 24, 3);
      g.fillStyle(0x55553a).fillTriangle(x - 6, y - 4, x + 6, y - 4, x, y - 14);
      g.lineStyle(2.5, 0xffd54f);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.45;
        g.lineBetween(x + Math.cos(a) * 16, y - 12 + Math.sin(a) * 10, x + Math.cos(a) * 26, y - 12 + Math.sin(a) * 18);
      }
      break;
    case 'artillery':
      // Three shells falling onto a crosshair.
      g.lineStyle(2.5, 0xe0e0e0, 0.9).strokeCircle(x, y + 8, 14);
      g.lineBetween(x - 20, y + 8, x + 20, y + 8).lineBetween(x, y - 12, x, y + 28);
      for (const [dx, dy] of [[-14, -18], [0, -24], [14, -18]] as const) {
        g.fillStyle(0x5b6346).fillRoundedRect(x + dx - 4, y + dy - 6, 8, 14, 3);
        g.fillStyle(0xd84315).fillTriangle(x + dx - 4, y + dy + 8, x + dx + 4, y + dy + 8, x + dx, y + dy + 14);
      }
      break;
    case 'orbitalLaser':
      // A satellite firing a beam straight down onto a burning spot.
      g.fillStyle(0x2ad4ff, 0.3).fillRect(x - 6, y - 14, 12, 36);
      g.fillStyle(0x9ff0ff).fillRect(x - 2, y - 14, 4, 36);
      g.fillStyle(0xf28c28).fillEllipse(x, y + 22, 26, 8);
      g.fillStyle(0xffd54f).fillEllipse(x, y + 22, 12, 4);
      g.fillStyle(0x8a96a3).fillRect(x - 6, y - 26, 12, 12);
      g.fillStyle(0x1f3a56).fillRect(x - 22, y - 24, 14, 8).fillRect(x + 8, y - 24, 14, 8);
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
const OUTLINED = new Set<EnemyTypeId>(['tribesman', 'wolf', 'brute', 'shieldbearer', 'mammoth', 'warrior', 'footman', 'knight', 'musketeer', 'pikeman', 'infantry', 'assault', 'android']);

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
    case 'musketeer':
      g.fillStyle(color).fillCircle(x, y, r);
      // Tricorn hat and musket.
      g.fillStyle(0x1f1f1f).fillTriangle(x - r * 0.8, y - r * 0.3, x + r * 0.8, y - r * 0.3, x, y - r * 0.95);
      g.lineStyle(3, 0x4a3220).lineBetween(x + r * 0.5, y + r * 0.7, x + r * 1.4, y - r * 0.8);
      break;
    case 'pikeman':
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0xa8adb4).fillEllipse(x, y - r * 0.35, r * 1.3, r * 0.6);
      g.lineStyle(2.5, 0x8d6236).lineBetween(x - r * 0.4, y + r * 0.9, x + r * 1.8, y - r * 1.6);
      g.fillStyle(0xbfc5c9).fillCircle(x + r * 1.8, y - r * 1.6, 2.5);
      break;
    case 'cuirassier':
      g.fillStyle(0x3e2f24).fillEllipse(x, y + r * 0.1, r * 2.4, r * 1.3);
      g.fillStyle(0x3a2a1c).fillCircle(x + r * 1.05, y - r * 0.2, r * 0.38);
      g.fillStyle(0xbfc5c9).fillCircle(x - r * 0.15, y - r * 0.5, r * 0.5);
      g.fillStyle(color).fillCircle(x - r * 0.15, y - r * 0.85, r * 0.28);
      break;
    case 'bombard':
      g.fillStyle(0x3a2a1c).fillCircle(x - r * 0.7, y + r * 0.6, r * 0.32).fillCircle(x + r * 0.6, y + r * 0.6, r * 0.32);
      g.fillStyle(0x5d3a1a).fillRect(x - r, y + r * 0.1, r * 2, r * 0.4);
      g.lineStyle(r * 0.75, color).lineBetween(x - r * 0.9, y, x + r * 1.1, y - r * 0.5);
      g.lineStyle(4, 0xc9a24a).lineBetween(x - r * 0.3, y - r * 0.5, x - r * 0.1, y + r * 0.25);
      g.fillStyle(0x111111).fillCircle(x + r * 1.15, y - r * 0.52, r * 0.22);
      break;
    case 'infantry':
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0x55553a).fillEllipse(x, y - r * 0.4, r * 1.6, r * 0.7);
      g.lineStyle(3, 0x3a2a1c).lineBetween(x + r * 0.5, y + r * 0.7, x + r * 1.4, y - r * 0.8);
      break;
    case 'dragoon':
      g.fillStyle(color).fillEllipse(x, y + r * 0.1, r * 2.4, r * 1.3);
      g.fillStyle(0x2a201a).fillCircle(x + r * 1.05, y - r * 0.2, r * 0.38);
      g.fillStyle(0x6b6a45).fillCircle(x - r * 0.15, y - r * 0.55, r * 0.45);
      g.lineStyle(2.5, 0x111111).lineBetween(x - r * 0.6, y - r * 0.2, x + r * 0.6, y - r * 1.1);
      break;
    case 'steamTank':
      g.fillStyle(0x2b2b2b).fillRoundedRect(x - r * 1.1, y + r * 0.25, r * 2.2, r * 0.6, 6);
      g.fillStyle(color).fillRect(x - r * 0.95, y - r * 0.55, r * 1.9, r * 0.85);
      g.fillStyle(0x45484e).fillRect(x - r * 0.4, y - r * 0.95, r * 0.9, r * 0.45);
      g.fillStyle(0x3c3c3c).fillRect(x - r * 0.8, y - r * 1.35, r * 0.25, r * 0.8);
      g.fillStyle(0x9e9e9e, 0.6).fillCircle(x - r * 0.68, y - r * 1.55, r * 0.22);
      g.fillStyle(0xc8783e);
      for (const dx of [-0.7, -0.2, 0.3, 0.8]) g.fillCircle(x + dx * r, y - r * 0.15, 1.8);
      break;
    case 'zeppelin':
      g.fillStyle(0x000000, 0.18).fillEllipse(x, y + r * 0.9, r * 2.4, r * 0.5);
      g.fillStyle(color).fillEllipse(x, y - r * 0.3, r * 2.6, r * 1.2);
      g.lineStyle(2, 0x8a8678);
      for (const dx of [-0.6, 0, 0.6]) g.lineBetween(x + dx * r, y - r * 0.88, x + dx * r, y + r * 0.28);
      g.fillStyle(0x8a8678).fillTriangle(x - r * 1.25, y - r * 0.3, x - r * 1.6, y - r * 0.85, x - r * 1.6, y + r * 0.25);
      g.fillStyle(0x4a3220).fillRect(x - r * 0.3, y + r * 0.3, r * 0.6, r * 0.25);
      break;
    case 'assault':
      // Helmet, body armour and an assault rifle.
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0x3e4530).fillRect(x - r * 0.6, y + r * 0.05, r * 1.2, r * 0.5);
      g.fillStyle(0x4a5236).fillEllipse(x, y - r * 0.4, r * 1.6, r * 0.8);
      g.lineStyle(3, 0x1f1f1f).lineBetween(x + r * 0.3, y + r * 0.5, x + r * 1.4, y - r * 0.5);
      break;
    case 'jeep':
      g.fillStyle(0x1f1f1f).fillCircle(x - r * 0.7, y + r * 0.55, r * 0.35).fillCircle(x + r * 0.7, y + r * 0.55, r * 0.35);
      g.fillStyle(color).fillRoundedRect(x - r * 1.15, y - r * 0.35, r * 2.3, r * 0.85, 4);
      g.fillStyle(0x9fb4c0).fillRect(x + r * 0.2, y - r * 0.75, r * 0.5, r * 0.45);
      g.fillStyle(0x5a5a3d).fillRect(x - r * 0.9, y - r * 0.6, r * 0.9, r * 0.3);
      g.lineStyle(2.5, 0x1f1f1f).lineBetween(x - r * 0.4, y - r * 0.6, x + r * 0.4, y - r * 1.1);
      break;
    case 'battleTank':
      // Flat turret with a long gun on wide tracks.
      g.fillStyle(0x2b2b2b).fillRoundedRect(x - r * 1.15, y + r * 0.2, r * 2.3, r * 0.65, 8);
      g.fillStyle(0x3c3c3c);
      for (const dx of [-0.8, -0.4, 0, 0.4, 0.8]) g.fillCircle(x + dx * r, y + r * 0.52, r * 0.14);
      g.fillStyle(color).fillRect(x - r * 1.0, y - r * 0.35, r * 2.0, r * 0.6);
      g.fillStyle(0x6b7352).fillRoundedRect(x - r * 0.55, y - r * 0.85, r * 1.05, r * 0.55, 6);
      g.lineStyle(r * 0.18, 0x45493a).lineBetween(x + r * 0.45, y - r * 0.6, x + r * 1.55, y - r * 0.7);
      break;
    case 'gunship':
      // Seen from above-front: a slim body, stub wings with rockets, the rotor disc.
      g.fillStyle(0x000000, 0.18).fillEllipse(x, y + r * 0.9, r * 2.2, r * 0.45);
      g.lineStyle(r * 0.18, color).lineBetween(x - r * 1.6, y - r * 0.35, x - r * 0.4, y - r * 0.3);
      g.fillStyle(0x2b2b2b).fillRect(x - r * 1.7, y - r * 0.7, r * 0.12, r * 0.7);
      g.fillStyle(color).fillEllipse(x, y - r * 0.25, r * 1.9, r * 0.9);
      g.fillStyle(0x9fb4c0).fillEllipse(x + r * 0.6, y - r * 0.4, r * 0.6, r * 0.45);
      g.fillStyle(0x2b2b2b).fillRect(x - r * 0.5, y + r * 0.1, r * 1.0, r * 0.18);
      g.fillStyle(0xd84315).fillCircle(x - r * 0.45, y + r * 0.2, r * 0.1).fillCircle(x + r * 0.45, y + r * 0.2, r * 0.1);
      g.lineStyle(3, 0x1f1f1f, 0.55).lineBetween(x - r * 1.5, y - r * 0.85, x + r * 1.5, y - r * 0.65);
      g.fillStyle(0x1f1f1f).fillCircle(x, y - r * 0.75, r * 0.1);
      break;
    case 'android':
      // A metal head with a glowing visor and an arm blade.
      g.fillStyle(color).fillCircle(x, y, r);
      g.fillStyle(0x5a6672).fillRoundedRect(x - r * 0.55, y - r * 0.75, r * 1.1, r * 0.7, 3);
      g.fillStyle(0xff5252).fillRect(x - r * 0.4, y - r * 0.5, r * 0.8, r * 0.18);
      g.lineStyle(3, 0xc8d2dc).lineBetween(x + r * 0.6, y + r * 0.4, x + r * 1.4, y - r * 0.6);
      break;
    case 'drone':
      // Four rotors around a small body with a red sensor.
      g.lineStyle(3, 0x2b2f36);
      g.lineBetween(x - r * 0.9, y - r * 0.6, x + r * 0.9, y + r * 0.2).lineBetween(x + r * 0.9, y - r * 0.6, x - r * 0.9, y + r * 0.2);
      g.fillStyle(0x8a96a3, 0.55);
      for (const [dx, dy] of [[-0.9, -0.6], [0.9, -0.6], [-0.9, 0.2], [0.9, 0.2]] as const) g.fillEllipse(x + dx * r, y + dy * r, r * 0.9, r * 0.35);
      g.fillStyle(color).fillRoundedRect(x - r * 0.45, y - r * 0.5, r * 0.9, r * 0.6, 4);
      g.fillStyle(0xff5252).fillCircle(x + r * 0.2, y - r * 0.2, r * 0.13);
      break;
    case 'hoverTank':
      // A hull floating on a blue glow, with a twin-barrel turret.
      g.fillStyle(0x2ad4ff, 0.35).fillEllipse(x, y + r * 0.55, r * 2.1, r * 0.5);
      g.fillStyle(color).fillRoundedRect(x - r * 1.1, y - r * 0.3, r * 2.2, r * 0.75, 10);
      g.fillStyle(0x3a4450).fillRect(x - r * 1.0, y + r * 0.25, r * 2.0, r * 0.15);
      g.fillStyle(0x8a96a3).fillRoundedRect(x - r * 0.5, y - r * 0.8, r * 1.0, r * 0.55, 8);
      g.lineStyle(r * 0.12, 0x3a4450);
      g.lineBetween(x + r * 0.4, y - r * 0.65, x + r * 1.5, y - r * 0.7).lineBetween(x + r * 0.4, y - r * 0.45, x + r * 1.5, y - r * 0.5);
      g.fillStyle(0x2ad4ff).fillCircle(x - r * 0.2, y - r * 0.55, r * 0.08);
      break;
    case 'mothership':
      // A flat disc with a domed bridge and a ring of lights.
      g.fillStyle(0x000000, 0.2).fillEllipse(x, y + r * 0.9, r * 2.4, r * 0.5);
      g.fillStyle(0x2ad4ff, 0.25).fillEllipse(x, y + r * 0.2, r * 1.4, r * 0.4);
      g.fillStyle(color).fillEllipse(x, y - r * 0.15, r * 2.8, r * 0.9);
      g.fillStyle(0x5a6672).fillEllipse(x, y - r * 0.25, r * 2.2, r * 0.55);
      g.fillStyle(0x8fa3b2).fillEllipse(x, y - r * 0.5, r * 0.9, r * 0.55);
      g.fillStyle(0x9ff0ff, 0.7).fillEllipse(x + r * 0.1, y - r * 0.6, r * 0.4, r * 0.2);
      g.fillStyle(0xff5252);
      for (const dx of [-1.15, -0.6, 0, 0.6, 1.15]) g.fillCircle(x + dx * r, y - r * 0.05 + Math.abs(dx) * r * -0.05, r * 0.07);
      break;
    default:
      g.fillStyle(color).fillCircle(x, y, r);
  }
  if (OUTLINED.has(enemy.type.id)) g.lineStyle(2, 0x000000, 0.45).strokeCircle(x, y, r);
  drawEnemyHealth(g, enemy);
}

/** The health bar above a wounded enemy (bosses use the big bar under the HUD). */
export function drawEnemyHealth(g: Phaser.GameObjects.Graphics, enemy: Enemy, top = enemy.y - enemy.type.radius): void {
  if (enemy.hp >= enemy.type.hp || enemy.type.boss) return;
  const r = enemy.type.radius;
  const w = Math.max(24, r * 2 + 6);
  const ratio = Math.max(0, enemy.hp / enemy.type.hp);
  g.fillStyle(0x000000, 0.7).fillRect(enemy.x - w / 2, top - 12, w, 6);
  g.fillStyle(ratio > 0.5 ? 0x81c784 : ratio > 0.25 ? 0xffd54f : 0xe57373).fillRect(enemy.x - w / 2 + 1, top - 11, (w - 2) * ratio, 4);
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
    case 'ball':
      g.fillStyle(0x000000, 0.25).fillCircle(p.x + 3, p.y + 5, 6);
      g.fillStyle(0x2b2b2b).fillCircle(p.x, p.y, 6);
      g.fillStyle(0x6e6e6e).fillCircle(p.x - 2, p.y - 2, 2);
      break;
    case 'shot':
      // A bright streak; the ball itself is too small to see.
      g.lineStyle(2, 0xffe082, 0.9).lineBetween(p.x - Math.cos(angle) * 12, p.y - Math.sin(angle) * 12, p.x, p.y);
      break;
    case 'rocket': {
      // A short body with a flame trail behind it.
      const cx = Math.cos(angle);
      const cy = Math.sin(angle);
      g.fillStyle(0xf28c28, 0.8).fillTriangle(p.x - cx * 10 - cy * 3, p.y - cy * 10 + cx * 3, p.x - cx * 10 + cy * 3, p.y - cy * 10 - cx * 3, p.x - cx * 22, p.y - cy * 22);
      g.lineStyle(4, 0x5b6346).lineBetween(p.x - cx * 10, p.y - cy * 10, p.x, p.y);
      g.fillStyle(0xd84315).fillCircle(p.x, p.y, 2.5);
      break;
    }
    case 'beam':
      // A pulse of light with a soft glow.
      g.lineStyle(6, 0x2ad4ff, 0.3).lineBetween(p.x - Math.cos(angle) * 30, p.y - Math.sin(angle) * 30, p.x, p.y);
      g.lineStyle(2, 0xe6f6ff).lineBetween(p.x - Math.cos(angle) * 30, p.y - Math.sin(angle) * 30, p.x, p.y);
      break;
    case 'slug':
      // A dark slug with a long, bright wake.
      g.lineStyle(3, 0x9ff0ff, 0.6).lineBetween(p.x - Math.cos(angle) * 34, p.y - Math.sin(angle) * 34, p.x, p.y);
      g.fillStyle(0x3a4450).fillCircle(p.x, p.y, 4);
      g.fillStyle(0xe6f6ff).fillCircle(p.x, p.y, 1.5);
      break;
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
    case 'gunpowder':
      // Low star-fort bastion of brick with a cannon port.
      g.fillStyle(0x6e3b2a).fillTriangle(-70, 40, 70, 40, 0, -10);
      g.fillStyle(0x8a4e36).fillRect(-58, -36, 116, 76);
      g.fillStyle(0x9a5a3e).fillTriangle(-74, -36, -40, -36, -58, -58).fillTriangle(40, -36, 74, -36, 58, -58);
      g.fillStyle(0x7a4430).fillRect(-58, -44, 116, 10);
      g.fillStyle(0x2b1d10).fillRoundedRect(-16, 2, 32, 38, { tl: 16, tr: 16, bl: 0, br: 0 });
      g.fillStyle(0x2b2b2b).fillCircle(-36, -16, 6).fillCircle(36, -16, 6);
      g.lineStyle(3, 0x4a2f15).lineBetween(0, -44, 0, -90);
      g.fillStyle(0x1e88e5).fillRect(0, -90, 26, 16);
      break;
    case 'industrial':
      // Brick works with a smoking chimney and a riveted steel gate.
      g.fillStyle(0x7a4430).fillRect(-62, -40, 124, 80);
      g.fillStyle(0x5a5650).fillTriangle(-66, -40, 0, -40, -33, -64).fillTriangle(0, -40, 66, -40, 33, -64);
      g.fillStyle(0x6a3a28).fillRect(34, -100, 16, 60);
      g.fillStyle(0x9e9e9e, 0.55).fillCircle(42, -108, 8).fillCircle(50, -120, 10);
      g.fillStyle(0x45484e).fillRect(-20, 0, 40, 40);
      g.fillStyle(0xc8783e);
      for (const dx of [-14, 0, 14]) g.fillCircle(dx, 6, 2).fillCircle(dx, 34, 2);
      g.fillStyle(0xf0c674, 0.8).fillRect(-50, -26, 14, 12).fillRect(-30, -26, 14, 12);
      break;
    case 'modern':
      // Concrete command bunker with a radar dish, a blast door and the flag.
      g.fillStyle(0x7a7a72).fillRoundedRect(-66, -36, 132, 76, { tl: 18, tr: 18, bl: 0, br: 0 });
      g.fillStyle(0x8e8e86).fillRect(-58, -26, 116, 10);
      g.fillStyle(0x2b2b2b).fillRect(-44, -10, 22, 6).fillRect(22, -10, 22, 6);
      g.fillStyle(0x4c5a3a).fillRect(-20, 0, 40, 40);
      g.lineStyle(2, 0x2b2b2b).lineBetween(-20, 20, 20, 20).lineBetween(0, 0, 0, 40);
      g.lineStyle(3, 0x3c3c3c).lineBetween(-36, -36, -36, -60);
      g.fillStyle(0xbfc5c9).fillEllipse(-36, -66, 30, 14);
      g.fillStyle(0x3c3c3c).fillCircle(-36, -66, 3);
      g.lineStyle(3, 0x3c3c3c).lineBetween(40, -36, 40, -90);
      g.fillStyle(0x1e88e5).fillRect(40, -90, 26, 16);
      break;
    case 'future':
      // An alloy citadel under a shimmering energy dome.
      g.fillStyle(0x3a4450).fillRect(-62, -30, 124, 70);
      g.fillStyle(0x5a6672).fillRect(-50, -54, 100, 26);
      g.fillStyle(0x8a96a3).fillRect(-14, -84, 28, 32);
      g.fillStyle(0x9ff0ff, 0.9).fillRect(-44, -46, 88, 6).fillRect(-8, -78, 16, 6);
      g.fillStyle(0x2ad4ff, 0.85).fillRect(-18, 0, 36, 40);
      g.fillStyle(0x9ff0ff).fillRect(-18, 0, 36, 4);
      g.fillStyle(0x2ad4ff, 0.12).fillCircle(0, -10, 86);
      g.lineStyle(2, 0x2ad4ff, 0.55).strokeCircle(0, -10, 86);
      g.lineStyle(3, 0x3a4450).lineBetween(46, -30, 46, -100);
      g.fillStyle(0x1e88e5).fillRect(46, -100, 26, 16);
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

/** Stone age: wooden stakes, hide tents, a thatched stall. */
function drawStoneBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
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

/**
 * Pictures of the bastion buildings in the look of an era, centred on (x, y),
 * about 140 x 90 px. Eras without their own pictures use the latest earlier ones.
 */
export function drawBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, era: EraId, x: number, y: number): void {
  const index = ERAS.findIndex((e) => e.id === era);
  if (index >= ERAS.findIndex((e) => e.id === 'future')) drawFutureBuilding(g, id, x, y);
  else if (index >= ERAS.findIndex((e) => e.id === 'modern')) drawModernBuilding(g, id, x, y);
  else if (index >= ERAS.findIndex((e) => e.id === 'industrial')) drawIndustrialBuilding(g, id, x, y);
  else if (index >= ERAS.findIndex((e) => e.id === 'gunpowder')) drawGunpowderBuilding(g, id, x, y);
  else if (index >= ERAS.findIndex((e) => e.id === 'medieval')) drawMedievalBuilding(g, id, x, y);
  else if (index >= ERAS.findIndex((e) => e.id === 'bronze')) drawBronzeBuilding(g, id, x, y);
  else drawStoneBuilding(g, id, x, y);
}

/** Bronze age: mud brick, cast bronze, linen awnings. */
function drawBronzeBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade': {
      // Mud-brick wall with battlements.
      g.fillStyle(0xa8794a).fillRect(x - 68, y - 24, 136, 56);
      for (let i = 0; i < 5; i++) g.fillRect(x - 68 + i * 30, y - 40, 16, 16);
      g.lineStyle(2, 0x7a5432);
      for (let row = 0; row < 4; row++) {
        const ry = y - 24 + row * 14;
        g.lineBetween(x - 68, ry, x + 68, ry);
        for (let c = 0; c < 6; c++) {
          const cx = x - 68 + c * 28 + (row % 2) * 14;
          if (cx > x - 68 && cx < x + 68) g.lineBetween(cx, ry, cx, ry + 14);
        }
      }
      g.fillStyle(0x4a3220).fillRect(x - 12, y + 6, 24, 26);
      break;
    }
    case 'smithy':
      // Clay furnace, a crucible pouring bronze into a mould.
      g.fillStyle(0x8a5a36).fillRect(x - 64, y + 22, 128, 12);
      g.fillStyle(0x9c6b42).fillCircle(x - 28, y + 4, 30);
      g.fillStyle(0x9c6b42).fillRect(x - 58, y + 4, 60, 18);
      g.fillStyle(0x3a2414).fillRect(x - 40, y + 2, 24, 20);
      g.fillStyle(0xe25822).fillRect(x - 36, y + 8, 16, 14);
      g.fillStyle(0xffd54f).fillRect(x - 32, y + 14, 8, 8);
      g.fillStyle(0x6e6458).fillRect(x - 34, y - 44, 12, 20);
      g.fillStyle(0xcd7f32).fillRect(x + 18, y - 30, 26, 18);
      g.lineStyle(4, 0x6b4c2c).lineBetween(x + 44, y - 26, x + 60, y - 40);
      g.lineStyle(4, 0xffb74d).lineBetween(x + 22, y - 12, x + 30, y + 10);
      g.fillStyle(0x5a4a3a).fillRect(x + 14, y + 10, 40, 12);
      g.fillStyle(0xffb74d).fillRect(x + 20, y + 12, 28, 5);
      break;
    case 'barracks':
      // Flat-roofed mud-brick barracks with leaning spears and a banner.
      g.fillStyle(0xb08452).fillRect(x - 58, y - 14, 96, 48);
      g.fillStyle(0x8a6038).fillRect(x - 64, y - 22, 108, 10);
      g.fillStyle(0x3a2414).fillRect(x - 22, y + 6, 22, 28);
      g.fillStyle(0x3a2414).fillRect(x - 46, y - 2, 12, 10).fillRect(x + 14, y - 2, 12, 10);
      g.lineStyle(3, 0x6b4c2c);
      for (const dx of [50, 58, 66]) g.lineBetween(x + dx - 10, y + 34, x + dx, y - 28);
      g.fillStyle(0xcd7f32);
      for (const dx of [50, 58, 66]) g.fillTriangle(x + dx - 3, y - 26, x + dx + 3, y - 26, x + dx + 1, y - 36);
      g.lineStyle(3, 0x5d3a1a).lineBetween(x - 50, y - 22, x - 50, y - 54);
      g.fillStyle(0x1e88e5).fillTriangle(x - 50, y - 54, x - 26, y - 47, x - 50, y - 40);
      break;
    case 'market':
      // Striped linen awning over amphorae.
      g.fillStyle(0x8d6236).fillRect(x - 58, y - 24, 7, 58).fillRect(x + 51, y - 24, 7, 58);
      for (let i = 0; i < 6; i++) {
        g.fillStyle(i % 2 ? 0xe8dcc4 : 0xb5523b).fillRect(x - 64 + i * 21.3, y - 40, 21.3, 18);
        g.fillTriangle(x - 64 + i * 21.3, y - 22, x - 64 + (i + 1) * 21.3, y - 22, x - 64 + (i + 0.5) * 21.3, y - 14);
      }
      g.fillStyle(0x5d3a1a).fillRect(x - 50, y + 20, 100, 14);
      for (const dx of [-30, -6, 18]) {
        g.fillStyle(0xb5653a).fillEllipse(x + dx, y + 6, 18, 26);
        g.fillRect(x + dx - 3, y - 12, 6, 8);
        g.fillStyle(0x3a2414).fillRect(x + dx - 9, y + 4, 18, 2);
      }
      g.fillStyle(0xf0c674).fillCircle(x + 38, y + 14, 5).fillCircle(x + 44, y + 12, 5);
      break;
  }
}

/** Age of gunpowder: brick earthworks, cast guns, a merchant's counting house. */
function drawGunpowderBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade':
      // Angled brick bastion with an earth slope and a gun port.
      g.fillStyle(0x6f6248).fillTriangle(x - 70, y + 32, x + 70, y + 32, x, y + 4);
      g.fillStyle(0x8a4e36).fillTriangle(x - 70, y + 20, x - 30, y - 30, x - 30, y + 20);
      g.fillRect(x - 30, y - 30, 60, 50);
      g.fillTriangle(x + 30, y - 30, x + 70, y + 20, x + 30, y + 20);
      g.fillStyle(0x7a4430).fillRect(x - 30, y - 36, 60, 8);
      g.fillStyle(0x2b2b2b).fillCircle(x, y - 6, 7);
      g.lineStyle(3, 0x4a2f15).lineBetween(x + 22, y - 36, x + 22, y - 62);
      g.fillStyle(0x1e88e5).fillRect(x + 22, y - 62, 20, 12);
      break;
    case 'smithy':
      // Gun foundry: furnace, a fresh barrel cooling on trestles.
      g.fillStyle(0x7a4430).fillRect(x - 64, y - 20, 60, 54);
      g.fillStyle(0x5a3a28).fillTriangle(x - 70, y - 20, x + 2, y - 20, x - 34, y - 46);
      g.fillStyle(0x6a3a28).fillRect(x - 20, y - 60, 12, 30);
      g.fillStyle(0x9e9e9e, 0.6).fillCircle(x - 14, y - 66, 6);
      g.fillStyle(0xe25822).fillRect(x - 48, y + 6, 22, 28);
      g.fillStyle(0xffd54f).fillRect(x - 42, y + 16, 10, 18);
      g.fillStyle(0x5d3a1a).fillRect(x + 8, y + 14, 6, 20).fillRect(x + 52, y + 14, 6, 20);
      g.lineStyle(12, 0x3c3c3c).lineBetween(x + 4, y + 10, x + 64, y + 6);
      g.lineStyle(3, 0xc9a24a).lineBetween(x + 20, y + 4, x + 20, y + 16);
      break;
    case 'barracks':
      // Armoury: brick hall with a gable, stacked muskets and a drum.
      g.fillStyle(0x9a5a3e).fillRect(x - 56, y - 16, 84, 50);
      g.fillStyle(0x4a4d52).fillTriangle(x - 62, y - 16, x + 34, y - 16, x - 14, y - 46);
      g.fillStyle(0x2b1d10).fillRect(x - 26, y + 8, 24, 26);
      g.fillStyle(0xf0c674, 0.7).fillRect(x - 48, y - 4, 12, 10).fillRect(x + 10, y - 4, 12, 10);
      g.lineStyle(3, 0x4a3220);
      for (const dx of [44, 52, 60]) g.lineBetween(x + dx - 6, y + 34, x + dx + 2, y - 10);
      g.fillStyle(0xb5523b).fillRect(x + 36, y + 18, 26, 16);
      g.lineStyle(2, 0xf0c674).strokeRect(x + 36, y + 18, 26, 16);
      break;
    case 'market':
      // Counting house with stepped gable, crates and a scale.
      g.fillStyle(0xe6d6b4).fillRect(x - 40, y - 20, 60, 54);
      g.fillStyle(0x7a4430);
      for (let i = 0; i < 4; i++) g.fillRect(x - 40 + i * 8, y - 28 - i * 8, 60 - i * 16, 8);
      g.fillStyle(0x2b1d10).fillRect(x - 18, y + 10, 16, 24);
      g.fillStyle(0x6f9fc8).fillRect(x - 32, y - 10, 10, 12).fillRect(x + 4, y - 10, 10, 12);
      g.fillStyle(0x8d6236).fillRect(x + 28, y + 12, 22, 22).fillRect(x + 44, y + 20, 18, 14);
      g.lineStyle(2, 0x5d3a1a).strokeRect(x + 28, y + 12, 22, 22);
      g.fillStyle(0xf0c674).fillCircle(x + 34, y + 6, 5).fillCircle(x + 44, y + 6, 5);
      break;
  }
}

/** Industrialisation: brick, steel girders, smoke. */
function drawIndustrialBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade':
      // Concrete ring wall with a riveted steel gate and barbed wire.
      g.fillStyle(0x8e8a82).fillRect(x - 68, y - 22, 136, 54);
      g.fillStyle(0x7a766e).fillRect(x - 68, y - 22, 136, 8);
      g.fillStyle(0x45484e).fillRect(x - 18, y - 2, 36, 34);
      g.fillStyle(0xc8783e);
      for (const dx of [-12, 0, 12]) g.fillCircle(x + dx, y + 4, 2).fillCircle(x + dx, y + 26, 2);
      g.lineStyle(2, 0x3c3c3c);
      for (let i = 0; i < 9; i++) g.strokeCircle(x - 64 + i * 16, y - 30, 6);
      break;
    case 'smithy':
      // Steel works: sawtooth roof, two chimneys, glowing ingot.
      g.fillStyle(0x7a4430).fillRect(x - 64, y - 10, 100, 44);
      g.fillStyle(0x5a5650);
      for (let i = 0; i < 4; i++) g.fillTriangle(x - 64 + i * 25, y - 10, x - 39 + i * 25, y - 10, x - 39 + i * 25, y - 30);
      g.fillStyle(0x6a3a28).fillRect(x + 40, y - 66, 14, 100).fillRect(x + 20, y - 46, 12, 36);
      g.fillStyle(0x9e9e9e, 0.55).fillCircle(x + 47, y - 74, 8).fillCircle(x + 56, y - 86, 10).fillCircle(x + 26, y - 54, 6);
      g.fillStyle(0xf28c28).fillRect(x - 50, y + 12, 30, 10);
      g.fillStyle(0xffd54f).fillRect(x - 46, y + 14, 22, 4);
      break;
    case 'barracks':
      // Drill ground: brick barracks block with a flagpole.
      g.fillStyle(0x8a4e36).fillRect(x - 64, y - 14, 96, 48);
      g.fillStyle(0x45484e).fillRect(x - 68, y - 22, 104, 8);
      g.fillStyle(0xf0c674, 0.7);
      for (const dx of [-54, -34, -14, 6]) g.fillRect(x + dx, y - 4, 12, 12);
      g.fillStyle(0x2b1d10).fillRect(x - 26, y + 14, 20, 20);
      g.lineStyle(3, 0x3c3c3c).lineBetween(x + 52, y + 34, x + 52, y - 52);
      g.fillStyle(0x1e88e5).fillRect(x + 52, y - 52, 24, 14);
      break;
    case 'market':
      // Exchange: columned facade under a pediment, a ticker clock.
      g.fillStyle(0xd8d0c0).fillRect(x - 60, y - 12, 120, 46);
      g.fillStyle(0xc0b8a8).fillTriangle(x - 66, y - 12, x + 66, y - 12, x, y - 44);
      g.fillStyle(0xa8a090);
      for (let i = 0; i < 6; i++) g.fillRect(x - 52 + i * 20, y - 8, 8, 40);
      g.fillStyle(0x2b2b2b).fillCircle(x, y - 26, 8);
      g.lineStyle(2, 0xf0c674).lineBetween(x, y - 26, x, y - 32).lineBetween(x, y - 26, x + 5, y - 26);
      g.fillStyle(0x8e8a82).fillRect(x - 64, y + 30, 128, 6);
      break;
  }
}

/** Modern age: concrete, camouflage, glass and steel. */
function drawModernBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade':
      // A row of concrete barriers in front of a rounded bunker.
      g.fillStyle(0x7a7a72).fillRoundedRect(x - 50, y - 34, 100, 40, { tl: 20, tr: 20, bl: 0, br: 0 });
      g.fillStyle(0x2b2b2b).fillRect(x - 30, y - 18, 60, 6);
      g.fillStyle(0x9a9a92);
      for (let i = 0; i < 6; i++) {
        const bx = x - 66 + i * 24;
        g.fillTriangle(bx, y + 32, bx + 20, y + 32, bx + 10, y + 2);
        g.fillRect(bx + 5, y + 6, 10, 26);
      }
      break;
    case 'smithy':
      // Arms factory: a flat hall with a sawtooth roof and a tank on the yard.
      g.fillStyle(0x8e8e86).fillRect(x - 66, y - 14, 96, 48);
      g.fillStyle(0x9fb4c0);
      for (let i = 0; i < 4; i++) g.fillTriangle(x - 66 + i * 24, y - 14, x - 42 + i * 24, y - 14, x - 42 + i * 24, y - 32);
      g.fillStyle(0x2b2b2b).fillRect(x - 26, y + 10, 26, 24);
      g.fillStyle(0x2b2b2b).fillRoundedRect(x + 34, y + 20, 36, 12, 5);
      g.fillStyle(0x5b6346).fillRect(x + 36, y + 10, 32, 12).fillRect(x + 44, y + 2, 16, 10);
      g.lineStyle(3, 0x45493a).lineBetween(x + 58, y + 6, x + 72, y + 2);
      break;
    case 'barracks':
      // Military base: barrack blocks, a helipad and the flag.
      g.fillStyle(0x6f7d52).fillRect(x - 66, y - 10, 70, 22).fillRect(x - 66, y + 16, 70, 18);
      g.fillStyle(0x4c5a3a).fillRect(x - 66, y - 14, 70, 4).fillRect(x - 66, y + 12, 70, 4);
      g.fillStyle(0x55585a).fillCircle(x + 36, y + 10, 24);
      g.lineStyle(3, 0xe0e0e0).strokeCircle(x + 36, y + 10, 18);
      g.lineBetween(x + 29, y + 2, x + 29, y + 18).lineBetween(x + 43, y + 2, x + 43, y + 18).lineBetween(x + 29, y + 10, x + 43, y + 10);
      g.lineStyle(3, 0x3c3c3c).lineBetween(x + 64, y + 34, x + 64, y - 50);
      g.fillStyle(0x1e88e5).fillRect(x + 64, y - 50, 22, 14);
      break;
    case 'market':
      // Trade centre: a glass tower next to a low office block.
      g.fillStyle(0x5d7f96).fillRect(x - 20, y - 56, 44, 90);
      g.lineStyle(1.5, 0x9fc4dc, 0.8);
      for (let i = 1; i < 9; i++) g.lineBetween(x - 20, y - 56 + i * 10, x + 24, y - 56 + i * 10);
      g.lineBetween(x + 2, y - 56, x + 2, y + 34);
      g.fillStyle(0x8e8e86).fillRect(x - 64, y - 6, 42, 40).fillRect(x + 26, y + 4, 40, 30);
      g.fillStyle(0xf0c674, 0.7);
      for (const dy of [2, 16]) for (const dx of [-58, -44, -32]) g.fillRect(x + dx, y + dy, 8, 8);
      break;
  }
}

/** Future: alloy, energy and light. */
function drawFutureBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade':
      // A shield wall: emitter pylons with an energy curtain between them.
      g.fillStyle(0x2ad4ff, 0.25).fillRect(x - 60, y - 34, 120, 58);
      g.lineStyle(2, 0x9ff0ff, 0.7);
      for (let i = 0; i < 5; i++) g.lineBetween(x - 60, y - 26 + i * 12, x + 60, y - 26 + i * 12);
      for (const dx of [-66, -6, 54]) {
        g.fillStyle(0x3a4450).fillRect(x + dx, y - 44, 12, 76);
        g.fillStyle(0x9ff0ff).fillCircle(x + dx + 6, y - 46, 5);
      }
      g.fillStyle(0x5a6672).fillRect(x - 70, y + 24, 140, 10);
      break;
    case 'smithy':
      // Nano factory: a sleek hall with a printing arm and a glowing part.
      g.fillStyle(0x5a6672).fillRoundedRect(x - 66, y - 18, 110, 52, { tl: 24, tr: 4, bl: 0, br: 0 });
      g.fillStyle(0x9ff0ff, 0.8).fillRect(x - 56, y - 6, 90, 6);
      g.fillStyle(0x3a4450).fillRect(x - 26, y + 10, 30, 24);
      g.lineStyle(4, 0x8a96a3).lineBetween(x + 48, y + 34, x + 48, y - 20).lineBetween(x + 48, y - 20, x + 66, y - 4);
      g.fillStyle(0x2ad4ff).fillRect(x + 58, y + 18, 16, 16);
      g.fillStyle(0x9ff0ff).fillCircle(x + 66, y - 2, 3);
      break;
    case 'barracks':
      // Command centre: a domed tower and a landing ring.
      g.fillStyle(0x3a4450).fillRect(x - 60, y - 2, 64, 36);
      g.fillStyle(0x8a96a3).fillEllipse(x - 28, y - 2, 64, 30);
      g.fillStyle(0x9ff0ff, 0.8).fillEllipse(x - 28, y - 8, 28, 12);
      g.fillStyle(0x5a6672).fillEllipse(x + 40, y + 22, 54, 20);
      g.lineStyle(2, 0x2ad4ff).strokeEllipse(x + 40, y + 22, 42, 14);
      g.lineStyle(3, 0x3a4450).lineBetween(x + 64, y + 20, x + 64, y - 50);
      g.fillStyle(0x1e88e5).fillRect(x + 64, y - 50, 22, 14);
      break;
    case 'market':
      // Trade network: two slim towers linked by light, a data sphere above.
      g.fillStyle(0x3a4450).fillRect(x - 50, y - 50, 28, 84).fillRect(x + 22, y - 36, 28, 70);
      g.fillStyle(0x9ff0ff, 0.7);
      for (let i = 0; i < 6; i++) g.fillRect(x - 46, y - 44 + i * 13, 20, 4);
      for (let i = 0; i < 5; i++) g.fillRect(x + 26, y - 30 + i * 13, 20, 4);
      g.lineStyle(2, 0x2ad4ff, 0.8).lineBetween(x - 22, y - 20, x + 22, y - 10).lineBetween(x - 22, y + 4, x + 22, y + 14);
      g.fillStyle(0x2ad4ff, 0.35).fillCircle(x, y - 58, 14);
      g.fillStyle(0x9ff0ff).fillCircle(x, y - 58, 7);
      g.fillStyle(0x5a6672).fillRect(x - 64, y + 30, 128, 6);
      break;
  }
}

/** Middle ages: dressed stone, timber framing, iron. */
function drawMedievalBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
  switch (id) {
    case 'palisade': {
      // Stone curtain wall with merlons and a gate.
      g.fillStyle(0x8e8a82).fillRect(x - 68, y - 22, 136, 54);
      for (let i = 0; i < 6; i++) g.fillRect(x - 68 + i * 26, y - 38, 16, 16);
      g.lineStyle(2, 0x6a665e);
      for (let row = 0; row < 4; row++) {
        const ry = y - 22 + row * 13.5;
        g.lineBetween(x - 68, ry, x + 68, ry);
        for (let c = 0; c < 6; c++) {
          const cx = x - 68 + c * 26 + (row % 2) * 13;
          if (cx > x - 68 && cx < x + 68) g.lineBetween(cx, ry, cx, ry + 13.5);
        }
      }
      g.fillStyle(0x3a2a1c).fillRect(x - 14, y + 4, 28, 28);
      g.fillCircle(x, y + 4, 14);
      g.lineStyle(2, 0x5d5d5d);
      for (const dx of [-7, 0, 7]) g.lineBetween(x + dx, y - 6, x + dx, y + 32);
      break;
    }
    case 'smithy':
      // Timber-framed forge with a chimney, anvil in front.
      g.fillStyle(0xd8c8a8).fillRect(x - 60, y - 16, 70, 50);
      g.lineStyle(4, 0x4a3220);
      g.strokeRect(x - 60, y - 16, 70, 50);
      g.lineBetween(x - 60, y - 16, x - 25, y + 34);
      g.lineBetween(x + 10, y - 16, x - 25, y + 34);
      g.fillStyle(0x6a3a28).fillTriangle(x - 68, y - 16, x + 18, y - 16, x - 25, y - 50);
      g.fillStyle(0x7d7468).fillRect(x - 8, y - 56, 12, 30);
      g.fillStyle(0x9e9e9e, 0.6).fillCircle(x - 2, y - 62, 6).fillCircle(x + 6, y - 70, 5);
      g.fillStyle(0xe25822).fillRect(x - 40, y + 14, 14, 20);
      g.fillStyle(0x4a4a50).fillRect(x + 22, y + 10, 40, 10);
      g.fillRect(x + 32, y + 20, 18, 14);
      g.fillTriangle(x + 22, y + 10, x + 22, y + 20, x + 12, y + 12);
      g.lineStyle(5, 0x8d6236).lineBetween(x + 36, y - 22, x + 52, y + 4);
      g.fillStyle(0x5c5c66).fillRect(x + 28, y - 30, 18, 12);
      break;
    case 'barracks':
      // Round stone tower with a conical roof and the blue banner.
      g.fillStyle(0x8e8a82).fillRect(x - 26, y - 18, 52, 52);
      g.fillStyle(0x6a665e).fillRect(x - 26, y - 18, 10, 52);
      g.fillStyle(0x2f4a7a).fillTriangle(x - 34, y - 18, x + 34, y - 18, x, y - 58);
      g.fillStyle(0x3a2a1c).fillRect(x - 9, y + 12, 18, 22);
      g.fillCircle(x, y + 12, 9);
      g.fillStyle(0x2b2b2b).fillRect(x - 3, y - 8, 6, 12);
      for (const dx of [-58, 42]) {
        g.fillStyle(0x7a7066).fillRect(x + dx, y + 4, 16, 30);
        g.fillStyle(0x6a665e).fillRect(x + dx - 2, y - 2, 20, 6);
      }
      g.lineStyle(3, 0x4a3220).lineBetween(x, y - 58, x, y - 74);
      g.fillStyle(0x1e88e5).fillRect(x, y - 74, 22, 12);
      break;
    case 'market':
      // Gabled merchant's house with a sign and coin sacks.
      g.fillStyle(0xe6d6b4).fillRect(x - 48, y - 18, 64, 52);
      g.lineStyle(4, 0x4a3220);
      g.strokeRect(x - 48, y - 18, 64, 52);
      g.lineBetween(x - 48, y + 8, x + 16, y + 8);
      g.lineBetween(x - 16, y - 18, x - 16, y + 34);
      g.fillStyle(0x6a3a28).fillTriangle(x - 56, y - 18, x + 24, y - 18, x - 16, y - 54);
      g.fillStyle(0x3a2a1c).fillRect(x - 40, y + 14, 16, 20);
      g.fillStyle(0x88a8c8).fillRect(x - 8, y - 10, 16, 12);
      g.lineStyle(3, 0x4a3220).lineBetween(x + 16, y - 6, x + 40, y - 6);
      g.fillStyle(0xb8862b).fillRect(x + 28, y - 4, 18, 14);
      g.fillStyle(0xf0c674).fillCircle(x + 37, y + 3, 4);
      for (const dx of [36, 54]) {
        g.fillStyle(0xa58a5c).fillCircle(x + dx, y + 24, 10);
        g.fillTriangle(x + dx - 5, y + 16, x + dx + 5, y + 16, x + dx, y + 8);
      }
      g.fillStyle(0xf0c674).fillCircle(x + 45, y + 32, 4);
      break;
  }
}
