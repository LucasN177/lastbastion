import Phaser from 'phaser';
import { ENEMIES } from '../config/enemies';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { LEVEL_1 } from '../config/levels';
import { TOWER_ORDER, TOWERS } from '../config/towers';
import { Game, TICK, type GameEvent } from '../core/game';
import type { BuildSlot, TowerTypeId } from '../core/types';
import { Button } from '../ui/Button';
import { drawTower } from '../ui/draw';
import { COLORS, FONT_SANS, FONT_SERIF, MIN_TOUCH } from '../ui/theme';

const HUD_HEIGHT = 72;
const SLOT_RADIUS = 30;

const DEPTH = { map: 0, slots: 3, towers: 4, units: 5, range: 6, effects: 7, hud: 10, menu: 20, overlay: 100 };

export class GameScene extends Phaser.Scene {
  private sim!: Game;
  private accumulator = 0;
  private units!: Phaser.GameObjects.Graphics;
  private range!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private baseView!: Phaser.GameObjects.Container;
  private coinsText!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private waveButton!: Button;
  private hint?: Phaser.GameObjects.Text;
  private popup?: Phaser.GameObjects.Container;

  constructor() {
    super('Game');
  }

  create(): void {
    // Scenes are reused on restart, so all state is reset here.
    this.sim = new Game(LEVEL_1, { enemies: ENEMIES, towers: TOWERS });
    this.accumulator = 0;
    this.popup = undefined;
    this.hint = undefined;

    this.drawMap();
    this.createSlots();
    this.towerGraphics = this.add.graphics().setDepth(DEPTH.towers);
    this.units = this.add.graphics().setDepth(DEPTH.units);
    this.range = this.add.graphics().setDepth(DEPTH.range);
    this.createHud();

    this.hint = this.add
      .text(GAME_WIDTH * 0.7, GAME_HEIGHT - 30, 'Tippe auf einen Bauplatz, um einen Turm zu bauen', {
        fontFamily: FONT_SANS,
        fontSize: '24px',
        color: COLORS.text,
        backgroundColor: '#000000aa',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
  }

  update(_time: number, delta: number): void {
    // Fixed simulation steps; clamp long frames (tab switch, slow device).
    this.accumulator += Math.min(delta / 1000, 0.25);
    while (this.accumulator >= TICK) {
      for (const event of this.sim.update(TICK)) this.handleEvent(event);
      this.accumulator -= TICK;
    }
    this.drawUnits();
    this.refreshHud();
  }

  // --- Map -----------------------------------------------------------------

  private drawMap(): void {
    const g = this.add.graphics().setDepth(DEPTH.map);
    g.fillStyle(COLORS.grass).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Deterministic grass tufts and stones for texture.
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 140; i++) {
      const x = rand() * GAME_WIDTH;
      const y = HUD_HEIGHT + rand() * (GAME_HEIGHT - HUD_HEIGHT);
      if (this.sim.path.distanceTo({ x, y }) < 40) continue;
      if (i % 7 === 0) g.fillStyle(0x6f6a60, 0.8).fillCircle(x, y, 3 + rand() * 4);
      else g.fillStyle(COLORS.grassDark, 0.9).fillEllipse(x, y, 10 + rand() * 18, 5 + rand() * 6);
    }

    const points = this.sim.level.path;
    for (const [width, color] of [
      [60, COLORS.pathEdge],
      [48, COLORS.path],
    ] as const) {
      g.lineStyle(width, color);
      g.beginPath();
      g.moveTo(points[0]!.x, points[0]!.y);
      for (const p of points.slice(1)) g.lineTo(p.x, p.y);
      g.strokePath();
      g.fillStyle(color);
      for (const p of points) g.fillCircle(p.x, p.y, width / 2);
    }

    const end = points.at(-1)!;
    this.baseView = this.add.container(end.x + 40, end.y).setDepth(DEPTH.towers);
    const base = this.add.graphics();
    base.fillStyle(0x5d3a1a).fillRect(-55, -50, 110, 90);
    base.fillStyle(0x8d6236);
    for (let i = 0; i < 7; i++) base.fillTriangle(-55 + i * 16, -50, -47 + i * 16, -72, -39 + i * 16, -50);
    base.fillStyle(0x2b1d10).fillRect(-16, 4, 32, 36);
    base.fillStyle(0xe25822).fillCircle(30, -20, 6);
    this.baseView.add(base);
  }

  private createSlots(): void {
    for (const slot of this.sim.level.slots) {
      this.add
        .circle(slot.x, slot.y, SLOT_RADIUS, 0x000000, 0.22)
        .setStrokeStyle(3, COLORS.gold, 0.7)
        .setDepth(DEPTH.slots);
      this.add
        .zone(slot.x, slot.y, MIN_TOUCH, MIN_TOUCH)
        .setDepth(DEPTH.slots)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.onSlotPressed(slot));
    }

    // Tapping anywhere else closes popups.
    this.add
      .zone(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT)
      .setDepth(DEPTH.map)
      .setInteractive()
      .on('pointerdown', () => this.closePopup());
  }

  // --- HUD -----------------------------------------------------------------

  private createHud(): void {
    this.add.rectangle(GAME_WIDTH / 2, HUD_HEIGHT / 2, GAME_WIDTH, HUD_HEIGHT, COLORS.panel, 0.92).setDepth(DEPTH.hud);
    this.add.rectangle(GAME_WIDTH / 2, HUD_HEIGHT, GAME_WIDTH, 3, COLORS.panelBorder).setDepth(DEPTH.hud);

    const style = { fontFamily: FONT_SANS, fontSize: '30px', color: COLORS.text };
    this.add.circle(40, HUD_HEIGHT / 2, 14, 0xf0c674).setStrokeStyle(3, 0xb8862b).setDepth(DEPTH.hud);
    this.coinsText = this.add.text(64, HUD_HEIGHT / 2, '', style).setOrigin(0, 0.5).setDepth(DEPTH.hud);

    const heart = this.add.graphics().setDepth(DEPTH.hud);
    heart.fillStyle(0xe57373).fillCircle(214, 30, 9).fillCircle(230, 30, 9).fillTriangle(205, 34, 239, 34, 222, 52);
    this.hpText = this.add.text(252, HUD_HEIGHT / 2, '', style).setOrigin(0, 0.5).setDepth(DEPTH.hud);

    this.waveText = this.add
      .text(GAME_WIDTH / 2, HUD_HEIGHT / 2, '', { ...style, fontFamily: FONT_SERIF, color: COLORS.textGold })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    this.waveButton = new Button(this, {
      x: GAME_WIDTH - 150,
      y: HUD_HEIGHT / 2,
      width: 270,
      height: 54,
      label: '',
      onPress: () => {
        this.closePopup();
        this.sim.startNextWave();
      },
    }).setDepth(DEPTH.hud);
  }

  private refreshHud(): void {
    this.coinsText.setText(String(this.sim.coins));
    this.hpText.setText(`${this.sim.baseHp}/${this.sim.level.baseHp}`);
    this.waveText.setText(`Welle ${this.sim.wave}/${this.sim.totalWaves}`);
    this.waveButton.setLabel(this.sim.wave === 0 ? 'Erste Welle ▶' : 'Nächste Welle ▶');
    this.waveButton.setEnabled(this.sim.canStartWave);
  }

  // --- Building ------------------------------------------------------------

  private onSlotPressed(slot: BuildSlot): void {
    if (this.sim.isOver) return;
    const tower = this.sim.towerAt(slot.id);
    this.closePopup();
    if (tower) this.showTowerInfo(slot, tower.type.id);
    else this.openBuildMenu(slot);
  }

  private openBuildMenu(slot: BuildSlot): void {
    const cardW = 156;
    const cardH = 176;
    const gap = 14;
    const width = TOWER_ORDER.length * cardW + (TOWER_ORDER.length - 1) * gap;
    const x = Phaser.Math.Clamp(slot.x, width / 2 + 16, GAME_WIDTH - width / 2 - 16);
    const y = slot.y > GAME_HEIGHT / 2 ? slot.y - 140 : slot.y + 140;

    const popup = this.add.container(x, y).setDepth(DEPTH.menu);
    this.range.clear();
    this.range.lineStyle(2, 0xffffff, 0.5).strokeCircle(slot.x, slot.y, SLOT_RADIUS + 6);

    TOWER_ORDER.forEach((id, i) => {
      const type = TOWERS[id];
      const cx = -width / 2 + cardW / 2 + i * (cardW + gap);
      const affordable = this.sim.coins >= type.cost;
      const card = this.add.container(cx, 0).setAlpha(affordable ? 1 : 0.5);
      const bg = this.add.rectangle(0, 0, cardW, cardH, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
      const icon = this.add.graphics();
      drawTower(icon, id, 0, -40, 1.1);
      const name = this.add
        .text(0, 22, type.name, { fontFamily: FONT_SANS, fontSize: '24px', color: COLORS.text })
        .setOrigin(0.5);
      const cost = this.add
        .text(0, 60, `${type.cost}`, { fontFamily: FONT_SANS, fontSize: '28px', color: affordable ? COLORS.textGold : COLORS.danger })
        .setOrigin(0.5);
      const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.previewRange(slot, id));
      hit.on('pointerdown', () => this.tryBuild(slot, id));
      card.add([bg, icon, name, cost, hit]);
      popup.add(card);
    });

    this.popup = popup;
    popup.setScale(0.85);
    this.tweens.add({ targets: popup, scale: 1, duration: 120, ease: 'Back.easeOut' });
  }

  private previewRange(slot: BuildSlot, id: TowerTypeId): void {
    this.range.clear();
    this.range.fillStyle(0xffffff, 0.08).fillCircle(slot.x, slot.y, TOWERS[id].range);
    this.range.lineStyle(2, 0xffffff, 0.5).strokeCircle(slot.x, slot.y, TOWERS[id].range);
  }

  private tryBuild(slot: BuildSlot, id: TowerTypeId): void {
    const result = this.sim.build(slot.id, id);
    if (!result.ok) {
      if (result.reason === 'notEnoughCoins') this.floatText(slot.x, slot.y - 40, 'Nicht genug Coins', COLORS.danger);
      return;
    }
    this.closePopup();
    this.hint?.destroy();
    this.hint = undefined;
  }

  private showTowerInfo(slot: BuildSlot, id: TowerTypeId): void {
    const type = TOWERS[id];
    this.previewRange(slot, id);
    const label = this.add
      .text(slot.x, slot.y - 58, `${type.name} · Schaden ${type.damage} · Reichweite ${type.range}`, {
        fontFamily: FONT_SANS,
        fontSize: '24px',
        color: COLORS.text,
        backgroundColor: '#000000bb',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5);
    label.setX(Phaser.Math.Clamp(slot.x, label.width / 2 + 8, GAME_WIDTH - label.width / 2 - 8));
    this.popup = this.add.container(0, 0, [label]).setDepth(DEPTH.menu);
  }

  private closePopup(): void {
    this.popup?.destroy();
    this.popup = undefined;
    this.range.clear();
  }

  // --- Rendering -----------------------------------------------------------

  private drawTowers(): void {
    this.towerGraphics.clear();
    for (const tower of this.sim.towers) drawTower(this.towerGraphics, tower.type.id, tower.x, tower.y);
  }

  private drawUnits(): void {
    const g = this.units.clear();
    for (const enemy of this.sim.enemies) {
      const { x, y } = enemy;
      const r = enemy.type.radius;
      g.fillStyle(0x000000, 0.25).fillEllipse(x, y + r * 0.8, r * 2, r * 0.7);
      g.fillStyle(enemy.type.color).fillCircle(x, y, r);
      g.lineStyle(2, 0x000000, 0.5).strokeCircle(x, y, r);
      if (enemy.hp < enemy.type.hp) {
        const w = r * 2 + 6;
        const ratio = Math.max(0, enemy.hp / enemy.type.hp);
        g.fillStyle(0x000000, 0.7).fillRect(x - w / 2, y - r - 12, w, 6);
        g.fillStyle(ratio > 0.5 ? 0x81c784 : ratio > 0.25 ? 0xffd54f : 0xe57373).fillRect(x - w / 2 + 1, y - r - 11, (w - 2) * ratio, 4);
      }
    }
    for (const p of this.sim.projectiles) {
      if (p.towerType === 'spear') {
        const target = this.sim.enemies.find((e) => e.id === p.targetId);
        const angle = target ? Math.atan2(target.y - p.y, target.x - p.x) : 0;
        g.lineStyle(3, 0xd7c9a8).lineBetween(p.x - Math.cos(angle) * 22, p.y - Math.sin(angle) * 22, p.x, p.y);
      } else {
        g.fillStyle(0x6f6a60).fillCircle(p.x, p.y, 5);
      }
    }
  }

  // --- Events --------------------------------------------------------------

  private handleEvent(event: GameEvent): void {
    switch (event.type) {
      case 'towerBuilt':
        this.drawTowers();
        break;
      case 'enemyKilled':
        this.floatText(event.enemy.x, event.enemy.y - 20, `+${event.reward}`, COLORS.textGold);
        break;
      case 'baseHit':
        this.cameras.main.shake(120, 0.004);
        this.tweens.add({ targets: this.baseView, scale: 1.08, duration: 80, yoyo: true });
        break;
      case 'waveStarted':
        this.banner(`Welle ${event.wave}`);
        break;
      case 'waveCleared':
        this.banner(`Welle ${event.wave} überstanden · +${event.bonus}`);
        break;
      case 'won':
        this.showResult(true);
        break;
      case 'lost':
        this.showResult(false);
        break;
    }
  }

  private floatText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, { fontFamily: FONT_SANS, fontSize: '24px', color, stroke: '#000000', strokeThickness: 4 })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);
    this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  private banner(text: string): void {
    const t = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, text, {
        fontFamily: FONT_SERIF,
        fontSize: '48px',
        color: COLORS.textGold,
        stroke: '#000000',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects)
      .setAlpha(0);
    this.tweens.chain({
      targets: t,
      tweens: [
        { alpha: 1, duration: 200 },
        { alpha: 0, duration: 500, delay: 1100 },
      ],
      onComplete: () => t.destroy(),
    });
  }

  private showResult(won: boolean): void {
    this.closePopup();
    this.hint?.destroy();
    this.hint = undefined;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setInteractive();
    const panel = this.add.rectangle(cx, cy, 560, 340, COLORS.panel).setStrokeStyle(4, COLORS.gold);
    const title = this.add
      .text(cx, cy - 110, won ? 'Sieg!' : 'Die Bastion ist gefallen', {
        fontFamily: FONT_SERIF,
        fontSize: won ? '64px' : '44px',
        color: won ? COLORS.textGold : COLORS.danger,
      })
      .setOrigin(0.5);
    const detail = won
      ? `Alle ${this.sim.totalWaves} Wellen abgewehrt\nBasis: ${this.sim.baseHp}/${this.sim.level.baseHp} Leben`
      : `In Welle ${this.sim.wave} von ${this.sim.totalWaves}`;
    const text = this.add
      .text(cx, cy - 20, detail, { fontFamily: FONT_SANS, fontSize: '26px', color: COLORS.text, align: 'center' })
      .setOrigin(0.5);
    const again = new Button(this, { x: cx - 130, y: cy + 100, width: 220, height: 64, label: 'Nochmal', onPress: () => this.scene.restart() });
    const menu = new Button(this, { x: cx + 130, y: cy + 100, width: 220, height: 64, label: 'Menü', onPress: () => this.scene.start('Menu') });
    this.add.container(0, 0, [blocker, panel, title, text, again, menu]).setDepth(DEPTH.overlay);
  }
}
