import Phaser from 'phaser';
import { GAME_WIDTH } from '../config/game';
import { LEVELS } from '../config/levels';
import { isLevelUnlocked } from '../core/campaign';
import { loadGame } from '../storage';
import { Button } from '../ui/Button';
import { COLORS, FONT_SANS, FONT_SERIF } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel, starsText } from '../ui/widgets';

const CARD_W = 330;
const CARD_H = 330;

/** The campaign map of the current era: pick a level or go to the base. */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('Levels');
  }

  create(): void {
    const save = loadGame();
    const title = addTitle(this, GAME_WIDTH / 2, 70, 'Steinzeit');

    const back = new Button(this, { x: 0, y: 70, width: 150, height: 64, label: '‹ Menü', onPress: () => this.scene.start('Menu') });
    const coins = new CoinLabel(this, 0, 70).setAmount(save.coins);

    const gap = 36;
    const total = LEVELS.length * CARD_W + (LEVELS.length - 1) * gap;
    LEVELS.forEach((level, i) => {
      const x = GAME_WIDTH / 2 - total / 2 + CARD_W / 2 + i * (CARD_W + gap);
      const y = 345;
      const unlocked = isLevelUnlocked(save, LEVELS, i);
      const progress = save.levels[level.id];
      const card = this.add.container(x, y).setAlpha(unlocked ? 1 : 0.55);

      const bg = this.add.rectangle(0, 0, CARD_W, CARD_H, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
      const preview = this.add.graphics();
      drawPathPreview(preview, level.path, CARD_W - 40, 130, -CARD_H / 2 + 20);
      const number = this.add
        .text(0, 12, `Level ${i + 1}`, { fontFamily: FONT_SANS, fontSize: '20px', color: COLORS.textMuted })
        .setOrigin(0.5);
      const name = this.add.text(0, 46, level.name, { fontFamily: FONT_SERIF, fontSize: '32px', color: COLORS.text }).setOrigin(0.5);
      const stars = this.add
        .text(0, 92, starsText(progress?.stars ?? 0), { fontFamily: FONT_SANS, fontSize: '36px', color: COLORS.textGold })
        .setOrigin(0.5);
      const info = unlocked
        ? `${level.waves.length} Wellen · Belohnung ${level.reward}`
        : `Gewinne zuerst „${LEVELS[i - 1]!.name}“`;
      const detail = this.add
        .text(0, 138, info, { fontFamily: FONT_SANS, fontSize: '19px', color: unlocked ? COLORS.text : COLORS.danger })
        .setOrigin(0.5);
      const hit = this.add.zone(0, 0, CARD_W, CARD_H).setInteractive({ useHandCursor: unlocked });
      hit.on('pointerdown', () => bg.setFillStyle(unlocked ? COLORS.panelBorder : COLORS.panel));
      hit.on('pointerout', () => bg.setFillStyle(COLORS.panel));
      hit.on('pointerup', () => {
        bg.setFillStyle(COLORS.panel);
        if (unlocked) this.scene.start('Game', { levelIndex: i });
      });
      card.add([bg, preview, number, name, stars, detail, hit]);
    });

    new Button(this, {
      x: GAME_WIDTH / 2,
      y: 625,
      width: 340,
      height: 84,
      label: 'Bastion ausbauen',
      fontSize: 30,
      onPress: () => this.scene.start('Base'),
    });

    attachViewport(this, (view) => {
      title.setY(view.top + 60);
      back.setPosition(view.left + 100, view.top + 60);
      coins.setPosition(view.right - 40 - coins.labelWidth, view.top + 60);
    });
  }
}

/** A small schematic of the level route, scaled into a box at the top of the card. */
function drawPathPreview(g: Phaser.GameObjects.Graphics, path: readonly { x: number; y: number }[], width: number, height: number, top: number): void {
  const scale = Math.min(width / 1280, height / 720);
  const w = 1280 * scale;
  const h = 720 * scale;
  g.fillStyle(COLORS.grass).fillRect(-w / 2, top, w, h);
  g.lineStyle(8, COLORS.path);
  g.beginPath();
  path.forEach((p, i) => {
    const x = -w / 2 + Phaser.Math.Clamp(p.x, 0, 1280) * scale;
    const y = top + Phaser.Math.Clamp(p.y, 0, 720) * scale;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  });
  g.strokePath();
  const end = path.at(-1)!;
  g.fillStyle(0x5d3a1a).fillRect(-w / 2 + end.x * scale - 2, top + end.y * scale - 9, 18, 18);
}
