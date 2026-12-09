import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { BUILDING_ORDER, BUILDINGS } from '../config/base';
import { GAME_WIDTH } from '../config/game';
import { buildingLevel, buildingUpgradeCost, upgradeBuilding, type SaveData } from '../core/campaign';
import type { BuildingId } from '../core/types';
import { loadGame, saveGame } from '../storage';
import { Button } from '../ui/Button';
import { drawLevelPips } from '../ui/draw';
import { Particles } from '../ui/effects';
import { COLORS, FONT_SANS, FONT_SERIF } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel } from '../ui/widgets';

const CARD_W = 340;
const CARD_H = 400;

/** The bastion between levels: spend campaign coins on permanent upgrades. */
export class BaseScene extends Phaser.Scene {
  private save!: SaveData;
  private coins!: CoinLabel;
  private particles!: Particles;
  private refreshers: (() => void)[] = [];

  constructor() {
    super('Base');
  }

  create(): void {
    this.save = loadGame();
    this.refreshers = [];
    const title = addTitle(this, GAME_WIDTH / 2, 70, 'Deine Bastion');
    const back = new Button(this, { x: 0, y: 70, width: 150, height: 64, label: '‹ Karte', onPress: () => this.scene.start('Levels') });
    this.coins = new CoinLabel(this, 0, 70);
    this.particles = new Particles(this, 10);

    const gap = 30;
    const total = BUILDING_ORDER.length * CARD_W + (BUILDING_ORDER.length - 1) * gap;
    BUILDING_ORDER.forEach((id, i) => this.createCard(id, GAME_WIDTH / 2 - total / 2 + CARD_W / 2 + i * (CARD_W + gap), 375));

    this.refresh();
    attachViewport(this, (view) => {
      title.setY(view.top + 60);
      back.setPosition(view.left + 100, view.top + 60);
      this.coins.setPosition(view.right - 40 - this.coins.labelWidth, view.top + 60);
    });
  }

  update(_time: number, delta: number): void {
    this.particles.update(Math.min(delta / 1000, 0.1));
  }

  private createCard(id: BuildingId, x: number, y: number): void {
    const building = BUILDINGS[id];
    const card = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
    const icon = this.add.graphics();
    drawBuilding(icon, id, 0, -CARD_H / 2 + 80);
    const pips = this.add.graphics();
    const name = this.add.text(0, -22, building.name, { fontFamily: FONT_SERIF, fontSize: '32px', color: COLORS.text }).setOrigin(0.5);
    const current = this.add
      .text(0, 26, '', { fontFamily: FONT_SANS, fontSize: '21px', color: COLORS.text, align: 'center' })
      .setOrigin(0.5);
    const next = this.add
      .text(0, 62, '', { fontFamily: FONT_SANS, fontSize: '19px', color: COLORS.textMuted, align: 'center' })
      .setOrigin(0.5);
    const button = new Button(this, {
      x: 0,
      y: CARD_H / 2 - 62,
      width: 260,
      height: 84,
      label: '',
      fontSize: 24,
      onPress: () => {
        if (!upgradeBuilding(this.save, building).ok) return;
        saveGame(this.save);
        sfx.play('upgrade');
        this.particles.burst(x, y - CARD_H / 2 + 80, 0xf0c674, 24, 180, 4, 0.7);
        this.refresh();
      },
    });
    card.add([bg, icon, pips, name, current, next, button]);

    this.refreshers.push(() => {
      const level = buildingLevel(this.save, id);
      const max = building.levels.length;
      const cost = buildingUpgradeCost(this.save, building);
      pips.clear();
      drawLevelPips(pips, 0, -CARD_H / 2 + 150, level - 1, max);
      current.setText(level === 0 ? 'Noch nicht gebaut' : building.describe(building.levels[level - 1]!.value));
      const upcoming = building.levels[level];
      next.setText(upcoming ? `Nächste Stufe: ${building.describe(upcoming.value)}` : 'Höchste Stufe erreicht');
      button.setLabel(cost === undefined ? 'Max. Stufe' : `${level === 0 ? 'Bauen' : 'Ausbauen'} · ${cost}`);
      button.setEnabled(cost !== undefined && this.save.coins >= cost);
    });
  }

  private refresh(): void {
    this.coins.setAmount(this.save.coins);
    for (const refresh of this.refreshers) refresh();
  }
}

/** Simple stone-age pictures of the base buildings, centred on (x, y). */
function drawBuilding(g: Phaser.GameObjects.Graphics, id: BuildingId, x: number, y: number): void {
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
    case 'market':
      g.fillStyle(0xb8862b).fillTriangle(x - 64, y - 4, x + 64, y - 4, x, y - 50);
      g.fillStyle(0x8d6236).fillRect(x - 54, y - 4, 8, 40).fillRect(x + 46, y - 4, 8, 40);
      g.fillStyle(0x5d3a1a).fillRect(x - 50, y + 18, 100, 16);
      g.fillStyle(0xf0c674).fillCircle(x - 20, y + 12, 7).fillCircle(x, y + 10, 7).fillCircle(x + 20, y + 12, 7);
      break;
  }
}
