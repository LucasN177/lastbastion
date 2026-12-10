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
import { addPanel } from '../ui/Panel';
import { drawBuilding, drawLevelPips } from '../ui/draw';
import { addSpriteImage, ensureEraSprites, findSprite } from '../ui/sprites';
import { Particles } from '../ui/effects';
import { BUTTON, FONT_SANS, fontPx, SIGNAL, TYPE, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel, useEraTheme } from '../ui/widgets';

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
    useEraTheme(this, this.save.era);
    // After advancing to an era whose atlas is not loaded yet, rebuild once it is.
    if (ensureEraSprites(this, this.save.era, () => this.scene.restart())) return;
    this.refreshers = [];
    const title = addTitle(this, GAME_WIDTH / 2, 70, '');
    const back = new Button(this, { x: 0, y: 70, width: 150, height: BUTTON.M, label: '‹ Karte', onPress: () => this.scene.start('Levels') });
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
    const bg = addPanel(this, 0, 0, CARD_W, CARD_H);
    // Buildings change their look every era and draw.ts has pictures for later eras than the atlases:
    // only a sprite of the shown era itself replaces the code drawing.
    const found = findSprite(this, this.save.era, 'building', id);
    const sprite = found?.era === this.save.era ? found : undefined;
    const icon = sprite ? addSpriteImage(this, sprite, 0, -CARD_H / 2 + 80) : this.add.graphics();
    if (!sprite) drawBuilding(icon as Phaser.GameObjects.Graphics, id, this.save.era, 0, -CARD_H / 2 + 80);
    const pips = this.add.graphics();
    const name = this.add.text(0, -22, '', { fontFamily: UI.fontTitle, fontSize: fontPx('h3'), color: UI.text }).setOrigin(0.5);
    const current = this.add
      .text(0, 26, '', { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.text, align: 'center' })
      .setOrigin(0.5);
    const next = this.add
      .text(0, 58, '', { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.textMuted, align: 'center', wordWrap: { width: CARD_W - 24 } })
      .setOrigin(0.5);
    const button = new Button(this, {
      x: 0,
      y: CARD_H / 2 - 58,
      width: 230,
      height: BUTTON.L,
      label: '',
      fontSize: TYPE.body,
      onPress: () => {
        if (!upgradeBuilding(this.save, building).ok) return;
        saveGame(this.save);
        sfx.play('upgrade');
        this.particles.burst(x, y - CARD_H / 2 + 80, SIGNAL.coin, 24, 180, 4, 0.7);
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
    addPanel(this, 475, y, 850, 116);
    new Button(this, { x: 1075, y, width: 310, height: 116, label: 'Forschung ›', fontSize: TYPE.h3, onPress: () => this.scene.start('Research') });
    const heading = this.add
      .text(75, y - 20, '', { fontFamily: UI.fontTitle, fontSize: fontPx('h3'), color: UI.textAccent })
      .setOrigin(0, 0.5);
    const requirement = this.add
      .text(75, y + 22, '', { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text })
      .setOrigin(0, 0.5);
    const button = new Button(this, {
      x: 765,
      y,
      width: 250,
      height: BUTTON.L,
      label: '',
      fontSize: TYPE.body,
      onPress: () => {
        const result = advanceEra(this.save, LEVELS);
        if (!result.ok) return;
        saveGame(this.save);
        sfx.play('won');
        for (let i = 0; i < 5; i++) this.particles.burst(240 + i * 200, 330, result.era.color, 24, 220, 4, 0.9);
        this.refresh();
        // Rebuild in the new era's look once the celebration has played.
        this.time.delayedCall(900, () => this.scene.restart());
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
        else if (check.reason === 'maxEra') text = 'Die Bastion hat das letzte Zeitalter erreicht';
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
