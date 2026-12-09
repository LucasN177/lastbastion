import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { ENEMIES } from '../config/enemies';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { LEVEL_1 } from '../config/levels';
import { DAMAGE_TYPE_NAMES, TARGET_NAMES, TOWER_ORDER, TOWERS } from '../config/towers';
import {
  buildCost,
  Game,
  sellValue,
  TARGET_PRIORITIES,
  TICK,
  towerStats,
  upgradeCost,
  type Enemy,
  type GameEvent,
  type Tower,
} from '../core/game';
import type { BuildSlot, DamageType, TowerTypeId } from '../core/types';
import { Button } from '../ui/Button';
import { drawEnemy, drawLevelPips, drawTower } from '../ui/draw';
import { FloatingTexts, Particles } from '../ui/effects';
import { COLORS, FONT_SANS, FONT_SERIF, MIN_TOUCH } from '../ui/theme';

const HUD_HEIGHT = 72;
const SLOT_RADIUS = 30;
const SPEEDS = [1, 2] as const;

const DEPTH = { map: 0, slots: 3, towers: 4, units: 5, range: 6, effects: 7, hud: 10, menu: 20, overlay: 100 };

const IMPACT_COLORS: Record<DamageType, number[]> = {
  blunt: [0x8a8378, 0xb0a898],
  pierce: [0xd7c9a8, 0x9c8b6e],
  fire: [0xffd54f, 0xf28c28, 0xe25822],
};

export class GameScene extends Phaser.Scene {
  private sim!: Game;
  private accumulator = 0;
  private speedIndex = 0;
  private paused = false;
  private units!: Phaser.GameObjects.Graphics;
  private range!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private baseView!: Phaser.GameObjects.Container;
  private particles!: Particles;
  private floating!: FloatingTexts;
  private coinsText!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private waveButton!: Button;
  private speedButton!: Button;
  private hint?: Phaser.GameObjects.Text;
  private popup?: Phaser.GameObjects.Container;
  /** Keeps buttons in an open popup in sync with the current coins. */
  private refreshPopup?: () => void;
  private pauseMenu?: Phaser.GameObjects.Container;
  private hintStage = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    // Scenes are reused on restart, so all state is reset here.
    this.sim = new Game(LEVEL_1, { enemies: ENEMIES, towers: TOWERS });
    this.accumulator = 0;
    this.speedIndex = 0;
    this.paused = false;
    this.popup = undefined;
    this.refreshPopup = undefined;
    this.pauseMenu = undefined;
    this.hint = undefined;
    this.hintStage = 0;

    this.drawMap();
    this.createSlots();
    this.towerGraphics = this.add.graphics().setDepth(DEPTH.towers);
    this.units = this.add.graphics().setDepth(DEPTH.units);
    this.range = this.add.graphics().setDepth(DEPTH.range);
    this.particles = new Particles(this, DEPTH.effects);
    this.floating = new FloatingTexts(this, DEPTH.effects);
    this.createHud();
    this.showHint('Tippe auf einen Bauplatz, um einen Turm zu bauen');

    // Pause automatically when the app goes to the background (home button, call, tab switch).
    const onVisibility = () => {
      if (document.hidden && this.sim.status === 'running') this.openPauseMenu();
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => document.removeEventListener('visibilitychange', onVisibility));
  }

  update(_time: number, delta: number): void {
    if (!this.paused) {
      const speed = SPEEDS[this.speedIndex]!;
      // Fixed simulation steps; clamp long frames (slow device) to avoid a spiral of death.
      this.accumulator += Math.min(delta / 1000, 0.25) * speed;
      while (this.accumulator >= TICK) {
        for (const event of this.sim.update(TICK)) this.handleEvent(event);
        this.accumulator -= TICK;
      }
      this.particles.update(Math.min(delta / 1000, 0.1));
    }
    this.drawUnits();
    this.refreshHud();
    this.refreshPopup?.();
  }

  // --- Map -----------------------------------------------------------------

  private drawMap(): void {
    const g = this.add.graphics().setDepth(DEPTH.map);
    g.fillStyle(COLORS.grass).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Deterministic grass tufts and stones for texture.
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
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
      .text(560, HUD_HEIGHT / 2, '', { ...style, fontFamily: FONT_SERIF, color: COLORS.textGold })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    new Button(this, {
      x: 820,
      y: HUD_HEIGHT / 2,
      width: 100,
      height: 54,
      label: 'Pause',
      fontSize: 22,
      onPress: () => this.openPauseMenu(),
    }).setDepth(DEPTH.hud);

    this.speedButton = new Button(this, {
      x: 930,
      y: HUD_HEIGHT / 2,
      width: 84,
      height: 54,
      label: '1×',
      onPress: () => {
        this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
        this.speedButton.setLabel(`${SPEEDS[this.speedIndex]}×`);
      },
    }).setDepth(DEPTH.hud);

    this.waveButton = new Button(this, {
      x: GAME_WIDTH - 140,
      y: HUD_HEIGHT / 2,
      width: 250,
      height: 54,
      label: '',
      fontSize: 24,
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

  private showHint(text: string): void {
    this.hint?.destroy();
    this.hint = this.add
      .text(GAME_WIDTH * 0.7, GAME_HEIGHT - 30, text, {
        fontFamily: FONT_SANS,
        fontSize: '24px',
        color: COLORS.text,
        backgroundColor: '#000000aa',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
  }

  private hideHint(): void {
    this.hint?.destroy();
    this.hint = undefined;
  }

  // --- Building and tower management ----------------------------------------

  private onSlotPressed(slot: BuildSlot): void {
    if (this.sim.isOver || this.paused) return;
    const tower = this.sim.towerAt(slot.id);
    this.closePopup();
    if (tower) this.openTowerPanel(slot, tower);
    else this.openBuildMenu(slot);
  }

  /** Places a popup above or below the slot, fully on screen and clear of the HUD. */
  private popupPosition(slot: BuildSlot, width: number, height: number): { x: number; y: number } {
    const x = Phaser.Math.Clamp(slot.x, width / 2 + 12, GAME_WIDTH - width / 2 - 12);
    const above = slot.y - SLOT_RADIUS - 24 - height / 2;
    const below = slot.y + SLOT_RADIUS + 24 + height / 2;
    const y = above - height / 2 > HUD_HEIGHT + 8 ? above : below;
    return { x, y: Math.min(y, GAME_HEIGHT - height / 2 - 8) };
  }

  private openBuildMenu(slot: BuildSlot): void {
    const cardW = 156;
    const cardH = 176;
    const gap = 14;
    const width = TOWER_ORDER.length * cardW + (TOWER_ORDER.length - 1) * gap;
    const { x, y } = this.popupPosition(slot, width, cardH);

    const popup = this.add.container(x, y).setDepth(DEPTH.menu);
    this.markSlot(slot);

    const cards = TOWER_ORDER.map((id, i) => {
      const type = TOWERS[id];
      const cost = buildCost(type);
      const cx = -width / 2 + cardW / 2 + i * (cardW + gap);
      const card = this.add.container(cx, 0);
      const bg = this.add.rectangle(0, 0, cardW, cardH, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
      const icon = this.add.graphics();
      drawTower(icon, id, 0, -46, 1.1);
      const name = this.add.text(0, 6, type.name, { fontFamily: FONT_SANS, fontSize: '22px', color: COLORS.text }).setOrigin(0.5);
      const kind = this.add
        .text(0, 34, DAMAGE_TYPE_NAMES[type.damageType], { fontFamily: FONT_SANS, fontSize: '18px', color: COLORS.textMuted })
        .setOrigin(0.5);
      const costText = this.add.text(0, 66, `${cost}`, { fontFamily: FONT_SANS, fontSize: '28px', color: COLORS.textGold }).setOrigin(0.5);
      const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.previewRange(slot, type.levels[0]!.range));
      hit.on('pointerdown', () => this.tryBuild(slot, id));
      card.add([bg, icon, name, kind, costText, hit]);
      popup.add(card);
      return { card, costText, cost };
    });

    this.refreshPopup = () => {
      for (const { card, costText, cost } of cards) {
        const affordable = this.sim.coins >= cost;
        card.setAlpha(affordable ? 1 : 0.5);
        costText.setColor(affordable ? COLORS.textGold : COLORS.danger);
      }
    };
    this.refreshPopup();
    this.showPopup(popup);
  }

  private tryBuild(slot: BuildSlot, id: TowerTypeId): void {
    const result = this.sim.build(slot.id, id);
    if (!result.ok) {
      if (result.reason === 'notEnoughCoins') {
        sfx.play('deny');
        this.floating.show(slot.x, slot.y - 40, 'Nicht genug Coins', COLORS.danger, 24);
      }
      return;
    }
    this.closePopup();
    if (this.hintStage === 0) {
      this.hintStage = 1;
      this.showHint('Tippe auf einen Turm, um ihn zu verbessern');
    }
  }

  private openTowerPanel(slot: BuildSlot, tower: Tower): void {
    if (this.hintStage === 1) {
      this.hintStage = 2;
      this.hideHint();
    }
    const width = 460;
    const height = 210;
    const { x, y } = this.popupPosition(slot, width, height);
    const popup = this.add.container(x, y).setDepth(DEPTH.menu);
    const stats = towerStats(tower);
    this.previewRange(slot, stats.range);

    const bg = this.add.rectangle(0, 0, width, height, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
    // Swallow taps on the panel background so they don't close it.
    const blocker = this.add.zone(0, 0, width, height).setInteractive();
    const maxLevel = tower.type.levels.length;
    const title = this.add
      .text(-width / 2 + 20, -height / 2 + 16, `${tower.type.name} · Stufe ${tower.level + 1}/${maxLevel}`, {
        fontFamily: FONT_SERIF,
        fontSize: '26px',
        color: COLORS.textGold,
      })
      .setOrigin(0, 0);
    const parts = [
      `Schaden ${stats.damage}`,
      `Reichweite ${stats.range}`,
      DAMAGE_TYPE_NAMES[tower.type.damageType],
      ...(stats.splash ? [`Fläche ${stats.splash}`] : []),
    ];
    const info = this.add
      .text(-width / 2 + 20, -height / 2 + 54, parts.join(' · '), { fontFamily: FONT_SANS, fontSize: '20px', color: COLORS.text })
      .setOrigin(0, 0);
    popup.add([bg, blocker, title, info]);

    const buttonW = 136;
    const buttonY = height / 2 - 58;
    const nextCost = upgradeCost(tower);
    const upgrade = new Button(this, {
      x: -buttonW - 12,
      y: buttonY,
      width: buttonW,
      height: 84,
      fontSize: 20,
      label: nextCost === undefined ? 'Max. Stufe' : `Verbessern\n${nextCost}`,
      onPress: () => {
        if (this.sim.upgrade(slot.id).ok) this.reopenTowerPanel(slot);
      },
    });
    const targeting: Button = new Button(this, {
      x: 0,
      y: buttonY,
      width: buttonW,
      height: 84,
      fontSize: 20,
      label: `Ziel\n${TARGET_NAMES[tower.targeting]}`,
      onPress: () => {
        const next = TARGET_PRIORITIES[(TARGET_PRIORITIES.indexOf(tower.targeting) + 1) % TARGET_PRIORITIES.length]!;
        this.sim.setTargeting(slot.id, next);
        targeting.setLabel(`Ziel\n${TARGET_NAMES[next]}`);
      },
    });
    const sell = new Button(this, {
      x: buttonW + 12,
      y: buttonY,
      width: buttonW,
      height: 84,
      fontSize: 20,
      label: `Verkaufen\n+${sellValue(tower)}`,
      onPress: () => {
        this.sim.sell(slot.id);
        this.closePopup();
      },
    });
    popup.add([upgrade, targeting, sell]);

    this.refreshPopup = () => upgrade.setEnabled(nextCost !== undefined && this.sim.coins >= nextCost);
    this.refreshPopup();
    this.showPopup(popup);
  }

  private reopenTowerPanel(slot: BuildSlot): void {
    const tower = this.sim.towerAt(slot.id);
    this.closePopup();
    if (tower) this.openTowerPanel(slot, tower);
  }

  private showPopup(popup: Phaser.GameObjects.Container): void {
    this.popup = popup;
    popup.setScale(0.85);
    this.tweens.add({ targets: popup, scale: 1, duration: 120, ease: 'Back.easeOut' });
  }

  private markSlot(slot: BuildSlot): void {
    this.range.clear();
    this.range.lineStyle(3, 0xffffff, 0.7).strokeCircle(slot.x, slot.y, SLOT_RADIUS + 6);
  }

  private previewRange(slot: BuildSlot, radius: number): void {
    this.markSlot(slot);
    this.range.fillStyle(0xffffff, 0.08).fillCircle(slot.x, slot.y, radius);
    this.range.lineStyle(2, 0xffffff, 0.5).strokeCircle(slot.x, slot.y, radius);
  }

  private closePopup(): void {
    this.popup?.destroy();
    this.popup = undefined;
    this.refreshPopup = undefined;
    this.range.clear();
  }

  // --- Pause ---------------------------------------------------------------

  private openPauseMenu(): void {
    if (this.pauseMenu || this.sim.isOver) return;
    this.closePopup();
    this.paused = true;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = this.add.rectangle(cx, cy, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setInteractive();
    const panel = this.add.rectangle(cx, cy, 540, 380, COLORS.panel).setStrokeStyle(4, COLORS.gold);
    const title = this.add.text(cx, cy - 130, 'Pausiert', { fontFamily: FONT_SERIF, fontSize: '52px', color: COLORS.textGold }).setOrigin(0.5);
    const soundLabel = () => `Ton: ${sfx.enabled ? 'An' : 'Aus'}`;
    const sound: Button = new Button(this, {
      x: cx + 125,
      y: cy - 20,
      width: 220,
      height: 76,
      label: soundLabel(),
      onPress: () => {
        sfx.enabled = !sfx.enabled;
        sound.setLabel(soundLabel());
      },
    });
    const buttons = [
      new Button(this, { x: cx - 125, y: cy - 20, width: 220, height: 76, label: 'Weiter', onPress: () => this.closePauseMenu() }),
      sound,
      new Button(this, { x: cx - 125, y: cy + 90, width: 220, height: 76, label: 'Neustart', onPress: () => this.scene.restart() }),
      new Button(this, { x: cx + 125, y: cy + 90, width: 220, height: 76, label: 'Menü', onPress: () => this.scene.start('Menu') }),
    ];
    this.pauseMenu = this.add.container(0, 0, [blocker, panel, title, ...buttons]).setDepth(DEPTH.overlay);
  }

  private closePauseMenu(): void {
    this.pauseMenu?.destroy();
    this.pauseMenu = undefined;
    this.paused = false;
  }

  // --- Rendering -----------------------------------------------------------

  private drawTowers(): void {
    const g = this.towerGraphics.clear();
    for (const tower of this.sim.towers) {
      drawTower(g, tower.type.id, tower.x, tower.y);
      drawLevelPips(g, tower.x, tower.y + 36, tower.level, tower.type.levels.length);
    }
  }

  private drawUnits(): void {
    const g = this.units.clear();
    let boss: Enemy | undefined;
    for (const enemy of this.sim.enemies) {
      drawEnemy(g, enemy);
      if (enemy.type.boss) boss = enemy;
    }
    for (const p of this.sim.projectiles) {
      switch (p.towerType) {
        case 'spear': {
          const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
          g.lineStyle(3, 0xd7c9a8).lineBetween(p.x - Math.cos(angle) * 22, p.y - Math.sin(angle) * 22, p.x, p.y);
          break;
        }
        case 'fire':
          g.fillStyle(0xe25822, 0.35).fillCircle(p.x, p.y, 11);
          g.fillStyle(0xffd54f).fillCircle(p.x, p.y, 6);
          break;
        default:
          g.fillStyle(0x6f6a60).fillCircle(p.x, p.y, 5);
      }
    }
    if (boss) {
      // Boss health bar below the HUD.
      const w = 420;
      const y = HUD_HEIGHT + 22;
      const ratio = Math.max(0, boss.hp / boss.type.hp);
      g.fillStyle(0x000000, 0.7).fillRect(GAME_WIDTH / 2 - w / 2 - 3, y - 3, w + 6, 18);
      g.fillStyle(0xc62828).fillRect(GAME_WIDTH / 2 - w / 2, y, w * ratio, 12);
    }
  }

  // --- Events --------------------------------------------------------------

  private handleEvent(event: GameEvent): void {
    switch (event.type) {
      case 'towerBuilt':
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y + 10, 0x9b7a4d, 12, 140, 4);
        sfx.play('build');
        break;
      case 'towerUpgraded':
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y, 0xf0c674, 16, 160, 3, 0.6);
        sfx.play('upgrade');
        break;
      case 'towerSold':
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y, 0x9b7a4d, 14, 140, 4);
        this.floating.show(event.tower.x, event.tower.y - 30, `+${event.refund}`, COLORS.textGold, 26);
        sfx.play('sell');
        break;
      case 'towerFired':
        sfx.play(event.tower.type.id === 'slingshot' ? 'shoot' : event.tower.type.id);
        break;
      case 'impact': {
        for (const color of IMPACT_COLORS[event.damageType]) {
          this.particles.burst(event.x, event.y, color, event.splash ? 6 : 2, event.splash ? 180 : 90);
        }
        if (event.splash) this.particles.ring(event.x, event.y, event.splash, 0xf28c28);
        break;
      }
      case 'enemyHit': {
        const { enemy, damage, multiplier } = event;
        // Grey = resisted, orange = weak spot, white = normal.
        const color = multiplier < 1 ? '#9e9e9e' : multiplier > 1 ? '#ffb74d' : '#ffffff';
        const x = enemy.x + (Math.random() - 0.5) * 16;
        this.floating.show(x, enemy.y - enemy.type.radius - 8, String(Math.round(damage)), color, multiplier > 1 ? 24 : 20, 28, 600);
        sfx.play('hit');
        break;
      }
      case 'enemyKilled':
        this.particles.burst(event.enemy.x, event.enemy.y, event.enemy.type.color, event.enemy.type.boss ? 40 : 10, 150, 3.5, 0.5);
        this.floating.show(event.enemy.x, event.enemy.y - 30, `+${event.reward}`, COLORS.textGold, 26, 44, 900);
        sfx.play('kill');
        break;
      case 'baseHit':
        this.cameras.main.shake(120, 0.004);
        this.tweens.add({ targets: this.baseView, scale: 1.08, duration: 80, yoyo: true });
        this.particles.burst(this.baseView.x, this.baseView.y - 20, 0xe57373, 12, 160, 4);
        sfx.play('baseHit');
        break;
      case 'waveStarted': {
        const boss = this.sim.level.waves[event.wave - 1]!.groups.some((g) => ENEMIES[g.enemy].boss);
        this.banner(boss ? `Welle ${event.wave} · Achtung, Mammut!` : `Welle ${event.wave}`);
        sfx.play('wave');
        break;
      }
      case 'waveCleared':
        this.banner(`Welle ${event.wave} überstanden · +${event.bonus}`);
        break;
      case 'won':
        sfx.play('won');
        this.showResult(true);
        break;
      case 'lost':
        sfx.play('lost');
        this.showResult(false);
        break;
    }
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
    this.hideHint();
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
