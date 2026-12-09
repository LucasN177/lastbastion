import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { BUILDING_ORDER, BUILDINGS } from '../config/base';
import { getEra } from '../config/eras';
import { GAME_WIDTH } from '../config/game';
import { LEVELS } from '../config/levels';
import {
  advanceEra,
  buildingLevel,
  buildingName,
  buildingUpgradeCost,
  checkEraAdvance,
  nextBuildingLevel,
  upgradeBuilding,
  type SaveData,
} from '../core/campaign';
import type { BuildingId } from '../core/types';
import { loadGame, saveGame } from '../storage';
import { Button } from '../ui/Button';
import { drawLevelPips } from '../ui/draw';
import { Particles } from '../ui/effects';
import { COLORS, FONT_SANS, FONT_SERIF } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel } from '../ui/widgets';

const CARD_W = 280;
const CARD_H = 380;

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
    const title = addTitle(this, GAME_WIDTH / 2, 70, '');
    const back = new Button(this, { x: 0, y: 70, width: 150, height: 64, label: '‹ Karte', onPress: () => this.scene.start('Levels') });
    this.coins = new CoinLabel(this, 0, 70);
    this.particles = new Particles(this, 10);

    const gap = 20;
    const total = BUILDING_ORDER.length * CARD_W + (BUILDING_ORDER.length - 1) * gap;
    BUILDING_ORDER.forEach((id, i) => this.createCard(id, GAME_WIDTH / 2 - total / 2 + CARD_W / 2 + i * (CARD_W + gap), 330));
    this.createEraPanel();
    this.refreshers.push(() => title.setText(`Deine Bastion · ${getEra(this.save.era).name}`));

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
    const name = this.add.text(0, -22, '', { fontFamily: FONT_SERIF, fontSize: '32px', color: COLORS.text }).setOrigin(0.5);
    const current = this.add
      .text(0, 26, '', { fontFamily: FONT_SANS, fontSize: '19px', color: COLORS.text, align: 'center' })
      .setOrigin(0.5);
    const next = this.add
      .text(0, 58, '', { fontFamily: FONT_SANS, fontSize: '16px', color: COLORS.textMuted, align: 'center', wordWrap: { width: CARD_W - 24 } })
      .setOrigin(0.5);
    const button = new Button(this, {
      x: 0,
      y: CARD_H / 2 - 58,
      width: 230,
      height: 84,
      label: '',
      fontSize: 22,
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
      const upcoming = nextBuildingLevel(this.save, building);
      name.setText(buildingName(building, this.save.era));
      pips.clear();
      drawLevelPips(pips, 0, -CARD_H / 2 + 150, level - 1, max);
      current.setText(level === 0 ? 'Noch nicht gebaut' : building.describe(building.levels[level - 1]!.value));
      next.setText(upcoming ? `Nächste Stufe: ${building.describe(upcoming.value)}` : 'Höchste Stufe erreicht');
      let label = `${level === 0 ? 'Bauen' : 'Ausbauen'} · ${cost}`;
      if (!upcoming) label = 'Max. Stufe';
      else if (cost === undefined) label = `Ab ${getEra(upcoming.era).name}`;
      button.setLabel(label);
      button.setEnabled(cost !== undefined && this.save.coins >= cost);
    });
  }

  /** Bottom panel: advance the bastion into the next era. */
  private createEraPanel(): void {
    const y = 620;
    this.add.rectangle(475, y, 850, 116, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
    new Button(this, { x: 1075, y, width: 310, height: 116, label: 'Forschung ›', fontSize: 30, onPress: () => this.scene.start('Research') });
    const heading = this.add
      .text(75, y - 20, '', { fontFamily: FONT_SERIF, fontSize: '28px', color: COLORS.textGold })
      .setOrigin(0, 0.5);
    const requirement = this.add
      .text(75, y + 22, '', { fontFamily: FONT_SANS, fontSize: '20px', color: COLORS.text })
      .setOrigin(0, 0.5);
    const button = new Button(this, {
      x: 765,
      y,
      width: 250,
      height: 84,
      label: '',
      fontSize: 24,
      onPress: () => {
        const result = advanceEra(this.save, LEVELS);
        if (!result.ok) return;
        saveGame(this.save);
        sfx.play('won');
        for (let i = 0; i < 5; i++) this.particles.burst(240 + i * 200, 330, result.era.color, 24, 220, 4, 0.9);
        this.refresh();
      },
    });

    this.refreshers.push(() => {
      const check = checkEraAdvance(this.save, LEVELS);
      const era = check.era;
      heading.setText(era ? `Nächstes Zeitalter: ${era.name}` : 'Höchstes Zeitalter erreicht');
      button.setLabel(era ? `Aufsteigen · ${era.advanceCost}` : '–');
      button.setEnabled(check.ok);
      let text = 'Neue Türme, Gegner, Karten und Gebäudestufen';
      if (!check.ok) {
        if (check.reason === 'levelsMissing') text = `Gewinne zuerst alle Level der ${getEra(this.save.era).name}`;
        else if (check.reason === 'notEnoughCoins') text = `Dir fehlen noch ${check.era.advanceCost - this.save.coins} Coins`;
        else text = 'Weitere Zeitalter folgen bald';
      }
      requirement.setText(text);
      button.setVisible(check.ok || check.reason === 'levelsMissing' || check.reason === 'notEnoughCoins');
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
