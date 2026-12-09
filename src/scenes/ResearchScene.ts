import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { ABILITIES } from '../config/abilities';
import { BUILDINGS } from '../config/base';
import { ERAS, eraIndex, getEra, type EraId } from '../config/eras';
import { GAME_WIDTH } from '../config/game';
import { RESEARCH } from '../config/research';
import { buyResearch, modifiersFor, researchState, type SaveData } from '../core/campaign';
import { abilityStats } from '../core/game';
import type { ResearchDefinition } from '../core/types';
import { loadGame, saveGame } from '../storage';
import { Button } from '../ui/Button';
import { addPanel } from '../ui/Panel';
import { drawAbilityIcon } from '../ui/draw';
import { addSpriteImage, findSprite } from '../ui/sprites';
import { Particles } from '../ui/effects';
import { BUTTON, FONT_SANS, fontPx, SIGNAL, TYPE, UI } from '../ui/theme';
import { attachViewport } from '../ui/viewport';
import { addTitle, CoinLabel, useEraTheme } from '../ui/widgets';

const CARD_W = 330;
const CARD_H = 158;
const COLUMN_GAP = 30;
const ROW_Y = [250, 450];

/** Eras that have research, one page each. */
const PAGES: readonly EraId[] = ERAS.map((e) => e.id).filter((id) => RESEARCH.some((r) => r.era === id));

/** The research tree: permanent bonuses bought with campaign coins, one page per era. */
export class ResearchScene extends Phaser.Scene {
  private save!: SaveData;
  private page = 0;
  private coins!: CoinLabel;
  private particles!: Particles;
  private refreshers: (() => void)[] = [];

  constructor() {
    super('Research');
  }

  init(data: { era?: EraId }): void {
    const save = loadGame();
    const reached = PAGES.filter((id) => eraIndex(id) <= eraIndex(save.era));
    this.page = Math.max(0, PAGES.indexOf(data.era ?? reached.at(-1) ?? PAGES[0]!));
  }

  create(): void {
    this.save = loadGame();
    this.refreshers = [];
    const era = getEra(PAGES[this.page]!);
    useEraTheme(this, era.id);
    const title = addTitle(this, GAME_WIDTH / 2, 70, `Forschung · ${era.name}`);
    // Long era names would run under the page arrows.
    title.setScale(Math.min(1, 540 / title.width));
    const back = new Button(this, { x: 0, y: 70, width: 170, height: BUTTON.M, label: '‹ Bastion', onPress: () => this.scene.start('Base') });
    this.coins = new CoinLabel(this, 0, 70);
    this.particles = new Particles(this, 10);
    const previous = new Button(this, {
      x: GAME_WIDTH / 2 - 330,
      y: 70,
      width: 84,
      height: BUTTON.M,
      label: '‹',
      fontSize: TYPE.h2,
      onPress: () => this.scene.restart({ era: PAGES[this.page - 1] }),
    }).setEnabled(this.page > 0);
    const next = new Button(this, {
      x: GAME_WIDTH / 2 + 330,
      y: 70,
      width: 84,
      height: BUTTON.M,
      label: '›',
      fontSize: TYPE.h2,
      onPress: () => this.scene.restart({ era: PAGES[this.page + 1] }),
    }).setEnabled(this.page < PAGES.length - 1);

    const nodes = RESEARCH.filter((r) => r.era === era.id);
    const lines = this.add.graphics();
    for (const node of nodes) {
      for (const parentId of node.requires) {
        const parent = nodes.find((n) => n.id === parentId)!;
        const from = cardPosition(parent);
        const to = cardPosition(node);
        lines.lineStyle(6, UI.border).lineBetween(from.x, from.y + CARD_H / 2, to.x, to.y - CARD_H / 2);
      }
    }
    for (const node of nodes) this.createCard(node);
    this.createAbilityPanel(era.id);

    this.refresh();
    attachViewport(this, (view) => {
      for (const item of [title, previous, next]) item.setY(view.top + 60);
      back.setPosition(view.left + 110, view.top + 60);
      this.coins.setPosition(view.right - 40 - this.coins.labelWidth, view.top + 60);
    });
  }

  update(_time: number, delta: number): void {
    this.particles.update(Math.min(delta / 1000, 0.1));
  }

  private createCard(node: ResearchDefinition): void {
    const { x, y } = cardPosition(node);
    const bg = addPanel(this, x, y, CARD_W, CARD_H);
    const name = this.add.text(x, y - 52, node.name, { fontFamily: UI.fontTitle, fontSize: fontPx('h3'), color: UI.text }).setOrigin(0.5);
    const description = this.add
      .text(x, y - 14, node.description, { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.textMuted, align: 'center', wordWrap: { width: CARD_W - 30 } })
      .setOrigin(0.5);
    const button = new Button(this, {
      x,
      y: y + 44,
      width: 260,
      height: BUTTON.M,
      label: '',
      fontSize: TYPE.body,
      onPress: () => {
        if (!buyResearch(this.save, node).ok) return;
        saveGame(this.save);
        sfx.play('upgrade');
        this.particles.burst(x, y, SIGNAL.coin, 24, 180, 4, 0.7);
        this.refresh();
      },
    });

    this.refreshers.push(() => {
      const state = researchState(this.save, node);
      const done = state === 'done';
      bg.setStrokeStyle(3, done ? SIGNAL.success : UI.accent);
      for (const item of [bg, name, description]) item.setAlpha(state === 'eraLocked' || state === 'requires' ? 0.55 : 1);
      let label = `Erforschen · ${node.cost}`;
      if (done) label = 'Erforscht ✓';
      else if (state === 'eraLocked') label = `Ab ${getEra(node.era).name}`;
      else if (state === 'requires') label = `Erst ${node.requires.map((id) => RESEARCH.find((r) => r.id === id)!.name).join(', ')}`;
      button.setLabel(label);
      button.setEnabled(state === 'available' && this.save.coins >= node.cost);
    });
  }

  /** Shows the ability this era brings, with the values research has reached. */
  private createAbilityPanel(era: EraId): void {
    const ability = Object.values(ABILITIES).find((a) => a.era === era);
    if (!ability) return;
    const y = 625;
    addPanel(this, GAME_WIDTH / 2, y, 1090, 110);
    this.add.circle(160, y, 40, UI.panel).setStrokeStyle(3, UI.accent);
    const sprite = findSprite(this, PAGES[this.page]!, 'ability', ability.id);
    if (sprite) addSpriteImage(this, sprite, 160, y);
    else drawAbilityIcon(this.add.graphics(), ability.id, 160, y);
    const heading = this.add.text(225, y - 20, '', { fontFamily: UI.fontTitle, fontSize: fontPx('h3'), color: UI.textAccent }).setOrigin(0, 0.5);
    const details = this.add.text(225, y + 20, '', { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.text }).setOrigin(0, 0.5);
    this.refreshers.push(() => {
      const stats = abilityStats(ability, modifiersFor(this.save, BUILDINGS, RESEARCH));
      const reached = eraIndex(this.save.era) >= eraIndex(era);
      heading.setText(`Fähigkeit: ${ability.name}${reached ? '' : ` (ab ${getEra(era).name})`}`);
      const effect = stats.burn ? `Brand ${stats.burn.dps}/s` : `betäubt ${stats.stun} s`;
      details.setText(`${ability.description}  ·  Schaden ${stats.damage}, ${effect}, alle ${stats.cooldown} s`);
    });
  }

  private refresh(): void {
    this.coins.setAmount(this.save.coins);
    for (const refresh of this.refreshers) refresh();
  }
}

function cardPosition(node: ResearchDefinition): { x: number; y: number } {
  return { x: GAME_WIDTH / 2 + (node.column - 1) * (CARD_W + COLUMN_GAP), y: ROW_Y[node.row]! };
}
