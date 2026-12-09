import Phaser from 'phaser';
import { eraIndex, ERAS, getEra, type EraId, type EraTheme } from '../config/eras';
import { GAME_WIDTH } from '../config/game';
import { LEVELS } from '../config/levels';
import { hasReachedEra, isLevelUnlocked, isLevelWon, type SaveData } from '../core/campaign';
import { endlessId } from '../core/endless';
import type { LevelDefinition } from '../core/types';
import { loadEndlessRecords, loadGame, loadRun } from '../storage';
import { Button } from '../ui/Button';
import { addPanel } from '../ui/Panel';
import { ART } from '../ui/draw';
import { BUTTON, css, FONT_SANS, fontPx, SIGNAL, TYPE, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel, starsText, useEraTheme } from '../ui/widgets';

const CARD_W = 330;
const CARD_H = 330;

/** Eras that have levels, in timeline order: one page each. */
const PAGES: readonly EraId[] = ERAS.map((e) => e.id).filter((id) => LEVELS.some((l) => l.era === id));

/** The campaign map: one page per era; pick a level or go to the bastion. */
export class LevelSelectScene extends Phaser.Scene {
  private page = 0;

  constructor() {
    super('Levels');
  }

  init(data: { era?: EraId }): void {
    const save = loadGame();
    // Default to the latest era the bastion has reached.
    const reached = PAGES.filter((id) => eraIndex(id) <= eraIndex(save.era));
    const era = data.era ?? reached.at(-1) ?? PAGES[0]!;
    this.page = Math.max(0, PAGES.indexOf(era));
  }

  create(): void {
    const save = loadGame();
    const era = getEra(PAGES[this.page]!);
    useEraTheme(this, era.id);
    const title = addTitle(this, GAME_WIDTH / 2, 70, era.name);

    const back = new Button(this, { x: 0, y: 70, width: 150, height: BUTTON.M, label: '‹ Menü', onPress: () => this.scene.start('Menu') });
    const coins = new CoinLabel(this, 0, 70).setAmount(save.coins);
    const previous = new Button(this, {
      x: GAME_WIDTH / 2 - 250,
      y: 70,
      width: 84,
      height: BUTTON.M,
      label: '‹',
      fontSize: TYPE.h2,
      onPress: () => this.scene.restart({ era: PAGES[this.page - 1] }),
    }).setEnabled(this.page > 0);
    const next = new Button(this, {
      x: GAME_WIDTH / 2 + 250,
      y: 70,
      width: 84,
      height: BUTTON.M,
      label: '›',
      fontSize: TYPE.h2,
      onPress: () => this.scene.restart({ era: PAGES[this.page + 1] }),
    }).setEnabled(this.page < PAGES.length - 1);

    const levels = LEVELS.filter((l) => l.era === era.id);
    const gap = 36;
    const total = levels.length * CARD_W + (levels.length - 1) * gap;
    levels.forEach((level, i) => {
      this.createCard(save, level, GAME_WIDTH / 2 - total / 2 + CARD_W / 2 + i * (CARD_W + gap), 345, era.theme);
    });

    new Button(this, {
      x: GAME_WIDTH / 2 - 190,
      y: 605,
      width: 340,
      height: BUTTON.L,
      label: 'Bastion ausbauen',
      fontSize: TYPE.h3,
      onPress: () => this.scene.start('Base'),
    });
    this.createEndlessButton(save, levels.at(-1)!, GAME_WIDTH / 2 + 190, 605);

    attachViewport(this, (view) => {
      const y = view.top + 60;
      title.setY(y);
      previous.setY(y);
      next.setY(y);
      back.setPosition(view.left + 100, y);
      coins.setPosition(view.right - 40 - coins.labelWidth, y);
    });
  }

  /** Endless runs on the era's last map, open once that level is won. */
  private createEndlessButton(save: SaveData, last: LevelDefinition, x: number, y: number): void {
    const open = isLevelWon(save, last);
    const run = loadRun();
    const resume = open && run?.levelId === endlessId(last.era);
    const best = loadEndlessRecords()[last.era] ?? 0;
    new Button(this, {
      x,
      y,
      width: 340,
      height: BUTTON.L,
      label: resume ? `Endlos fortsetzen · W${run.wave + 1}` : 'Endlos-Modus',
      fontSize: TYPE.h3,
      onPress: () => this.scene.start('Game', { endless: last.era, resume }),
    }).setEnabled(open);
    const note = open ? (best > 0 ? `Rekord: ${best} Wellen` : 'Wie lange hält deine Bastion?') : `Gewinne „${last.name}“`;
    this.add
      .text(x, y + BUTTON.L / 2 + 24, note, { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: open ? UI.textMuted : css(SIGNAL.danger) })
      .setOrigin(0.5);
  }

  private createCard(save: SaveData, level: LevelDefinition, x: number, y: number, theme: EraTheme): void {
    const index = LEVELS.indexOf(level);
    const unlocked = isLevelUnlocked(save, LEVELS, index);
    const progress = save.levels[level.id];
    const card = this.add.container(x, y).setAlpha(unlocked ? 1 : 0.55);

    const bg = addPanel(this, 0, 0, CARD_W, CARD_H);
    const preview = this.add.graphics();
    drawPathPreview(preview, level.path, CARD_W - 40, 130, -CARD_H / 2 + 20, theme);
    const number = this.add
      .text(0, 12, `Level ${index + 1}`, { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.textMuted })
      .setOrigin(0.5);
    const name = this.add.text(0, 46, level.name, { fontFamily: UI.fontTitle, fontSize: fontPx('h3'), color: UI.text }).setOrigin(0.5);
    const stars = this.add
      .text(0, 92, starsText(progress?.stars ?? 0), { fontFamily: FONT_SANS, fontSize: fontPx('h2'), color: UI.textAccent })
      .setOrigin(0.5);
    const run = loadRun();
    const resume = unlocked && run?.levelId === level.id;
    let info = `${level.waves.length} Wellen · Belohnung ${level.reward}`;
    if (resume) info = `Fortsetzen ab Welle ${run.wave + 1} von ${level.waves.length}`;
    if (!hasReachedEra(save, level.era)) info = `Erst ab ${getEra(level.era).name}`;
    else if (!unlocked) info = `Gewinne zuerst „${LEVELS[index - 1]!.name}“`;
    const detail = this.add
      .text(0, 138, info, { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: resume ? UI.textAccent : unlocked ? UI.text : css(SIGNAL.danger) })
      .setOrigin(0.5);
    const hit = this.add.zone(0, 0, CARD_W, CARD_H).setInteractive({ useHandCursor: unlocked });
    hit.on('pointerdown', () => bg.setFillStyle(unlocked ? UI.panelRaised : UI.panel));
    hit.on('pointerout', () => bg.setFillStyle(UI.panel));
    hit.on('pointerup', () => {
      bg.setFillStyle(UI.panel);
      if (unlocked) this.scene.start('Game', { levelIndex: index, resume });
    });
    card.add([bg, preview, number, name, stars, detail, hit]);
  }
}

/** A small schematic of the level route, scaled into a box at the top of the card. */
function drawPathPreview(
  g: Phaser.GameObjects.Graphics,
  path: readonly { x: number; y: number }[],
  width: number,
  height: number,
  top: number,
  theme: EraTheme,
): void {
  const scale = Math.min(width / 1280, height / 720);
  const w = 1280 * scale;
  const h = 720 * scale;
  g.fillStyle(theme.grass).fillRect(-w / 2, top, w, h);
  g.lineStyle(8, theme.path);
  g.beginPath();
  path.forEach((p, i) => {
    const x = -w / 2 + Phaser.Math.Clamp(p.x, 0, 1280) * scale;
    const y = top + Phaser.Math.Clamp(p.y, 0, 720) * scale;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.strokePath();
  const end = path.at(-1)!;
  g.fillStyle(ART.baseMarker).fillRect(-w / 2 + end.x * scale - 2, top + end.y * scale - 9, 18, 18);
}
