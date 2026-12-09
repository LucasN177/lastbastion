import Phaser from 'phaser';
import { sfx } from '../audio/sfx';
import { ENEMIES } from '../config/enemies';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { BUILDINGS } from '../config/base';
import { LEVELS } from '../config/levels';
import { getEra, type EraId } from '../config/eras';
import { DAMAGE_TYPE_NAMES, TARGET_NAMES, TOWERS, towersForEra } from '../config/towers';
import {
  buildCost,
  ENGAGE_RADIUS,
  Game,
  isBarracks,
  sellValue,
  TARGET_PRIORITIES,
  TICK,
  towerStats,
  upgradeCost,
  type Enemy,
  type GameEvent,
  type Tower,
} from '../core/game';
import { modifiersFor, recordResult, troopsUnlocked, type RecordedResult } from '../core/campaign';
import { ABILITIES } from '../config/abilities';
import { RESEARCH } from '../config/research';
import { Path } from '../core/path';
import type { AbilityDefinition, AbilityId, BuildSlot, DamageType, TowerTypeId } from '../core/types';
import { loadGame, saveGame } from '../storage';
import { Button } from '../ui/Button';
import { drawAbilityIcon, drawEnemy, drawLevelPips, drawRallyFlag, drawSoldier, drawTower } from '../ui/draw';
import { FloatingTexts, Particles } from '../ui/effects';
import { COLORS, FONT_SANS, FONT_SERIF, MIN_TOUCH } from '../ui/theme';
import { attachViewport, computeView, type View } from '../ui/viewport';
import { addBlocker, CoinLabel, starsText } from '../ui/widgets';

const HUD_HEIGHT = 72;
/** Ability buttons in the HUD bar: x of the first one and spacing. */
const ABILITY_X = 410;
const ABILITY_STEP = 70;
const SLOT_RADIUS = 30;
const SPEEDS = [1, 2] as const;

const DEPTH = { map: 0, slots: 3, towers: 4, units: 5, range: 6, effects: 7, hud: 10, menu: 20, overlay: 100 };

const IMPACT_COLORS: Record<DamageType, number[]> = {
  blunt: [0x8a8378, 0xb0a898],
  pierce: [0xd7c9a8, 0x9c8b6e],
  fire: [0xffd54f, 0xf28c28, 0xe25822],
};

interface AbilityView {
  ability: AbilityDefinition;
  container: Phaser.GameObjects.Container;
  overlay: Phaser.GameObjects.Graphics;
  ring: Phaser.GameObjects.Graphics;
  timer: Phaser.GameObjects.Text;
  radius: number;
}

export class GameScene extends Phaser.Scene {
  private sim!: Game;
  private levelIndex = 0;
  /** The bastion's era: decides which towers can be built. */
  private era: EraId = 'stone';
  private view!: View;
  /** Repositions HUD elements anchored to the screen edges. */
  private layoutHud: (() => void)[] = [];
  private accumulator = 0;
  private speedIndex = 0;
  private paused = false;
  private units!: Phaser.GameObjects.Graphics;
  private range!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private baseView!: Phaser.GameObjects.Container;
  private particles!: Particles;
  private floating!: FloatingTexts;
  private coinsLabel!: CoinLabel;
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
  /** Whether the bastion can recruit troops (Kaserne built). */
  private troops = false;
  /** Set while the player picks a new rally point for this barracks slot. */
  private rallyFor?: BuildSlot;
  /** Ability waiting for the player to tap its target. */
  private aiming?: AbilityDefinition;
  private abilityViews: AbilityView[] = [];

  constructor() {
    super('Game');
  }

  init(data: { levelIndex?: number }): void {
    this.levelIndex = Phaser.Math.Clamp(data.levelIndex ?? 0, 0, LEVELS.length - 1);
  }

  create(): void {
    // Scenes are reused on restart, so all state is reset here.
    const save = loadGame();
    this.era = save.era;
    this.troops = troopsUnlocked(save);
    this.rallyFor = undefined;
    this.aiming = undefined;
    this.abilityViews = [];
    const modifiers = modifiersFor(save, BUILDINGS, RESEARCH, Object.values(ABILITIES));
    this.sim = new Game(LEVELS[this.levelIndex]!, { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES }, modifiers);
    this.view = computeView(this);
    this.layoutHud = [];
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
    if (this.levelIndex === 0) this.showHint('Tippe auf einen Bauplatz, um einen Turm zu bauen');
    else this.hintStage = 2;

    attachViewport(this, (view) => {
      this.view = view;
      for (const layout of this.layoutHud) layout();
      this.hint?.setY(view.bottom - 30);
    });

    const onMove = (pointer: Phaser.Input.Pointer) => {
      if (this.aiming) this.previewAbility(pointer.worldX, pointer.worldY);
    };
    this.input.on('pointermove', onMove);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.off('pointermove', onMove));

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
    this.refreshAbilities();
    this.refreshPopup?.();
  }

  // --- Map -----------------------------------------------------------------

  private drawMap(): void {
    const g = this.add.graphics().setDepth(DEPTH.map);
    const theme = getEra(this.sim.level.era).theme;
    // The map continues beyond the 1280×720 play area so wide and tall screens show no bars.
    const margin = 2000;
    g.fillStyle(theme.grass).fillRect(-margin, -margin, GAME_WIDTH + 2 * margin, GAME_HEIGHT + 2 * margin);

    // The route enters from far outside the screen.
    const route = this.sim.level.path;
    const [first, second] = [route[0]!, route[1]!];
    const length = Math.hypot(first.x - second.x, first.y - second.y);
    const points = [
      { x: first.x + ((first.x - second.x) / length) * margin, y: first.y + ((first.y - second.y) / length) * margin },
      ...route,
    ];
    const fullPath = new Path(points);

    // Deterministic grass tufts, stones and bushes; sparse inside the play area, bushes only outside it.
    let seed = 7 + this.levelIndex * 101;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const spread = { x: 1400, y: 700 };
    for (let i = 0; i < 1500; i++) {
      const x = -spread.x + rand() * (GAME_WIDTH + 2 * spread.x);
      const y = -spread.y + rand() * (GAME_HEIGHT + 2 * spread.y);
      const inside = x > 0 && x < GAME_WIDTH && y > 0 && y < GAME_HEIGHT;
      if (fullPath.distanceTo({ x, y }) < 40) continue;
      if (!inside && i % 23 === 0) {
        g.fillStyle(theme.grassDark, 0.95).fillCircle(x, y, 16 + rand() * 14);
        g.fillStyle(theme.grassDark, 0.95).fillCircle(x + 14, y - 8, 12 + rand() * 10);
      } else if (i % 7 === 0) g.fillStyle(0x6f6a60, 0.8).fillCircle(x, y, 3 + rand() * 4);
      else g.fillStyle(theme.grassDark, 0.9).fillEllipse(x, y, 10 + rand() * 18, 5 + rand() * 6);
    }

    for (const [width, color] of [
      [60, theme.pathEdge],
      [48, theme.path],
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
    drawBase(base, this.sim.level.era);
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
      .zone(GAME_WIDTH / 2, GAME_HEIGHT / 2, 10000, 10000)
      .setDepth(DEPTH.map)
      .setInteractive()
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        const point = { x: pointer.worldX, y: pointer.worldY };
        if (this.aiming) this.castAbility(point);
        else if (this.rallyFor) this.placeRally(this.rallyFor, point);
        else this.closePopup();
      });
  }

  // --- HUD -----------------------------------------------------------------

  private createHud(): void {
    const bar = this.add.rectangle(0, 0, 10, HUD_HEIGHT, COLORS.panel, 0.92).setOrigin(0).setDepth(DEPTH.hud);
    const line = this.add.rectangle(0, 0, 10, 3, COLORS.panelBorder).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    // Swallow taps on the bar so they don't reach the map.
    const barHit = this.add.zone(0, 0, 10, HUD_HEIGHT).setOrigin(0).setDepth(DEPTH.hud).setInteractive();

    const style = { fontFamily: FONT_SANS, fontSize: '30px', color: COLORS.text };
    this.coinsLabel = new CoinLabel(this, 0, 0).setDepth(DEPTH.hud);

    const heart = this.add.graphics().setDepth(DEPTH.hud);
    heart.fillStyle(0xe57373).fillCircle(-8, -6, 9).fillCircle(8, -6, 9).fillTriangle(-17, -2, 17, -2, 0, 16);
    this.hpText = this.add.text(0, 0, '', style).setOrigin(0, 0.5).setDepth(DEPTH.hud);

    this.waveText = this.add
      .text(0, 0, '', { ...style, fontFamily: FONT_SERIF, color: COLORS.textGold })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    const pause = new Button(this, {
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

    this.layoutHud.push(() => {
      const { left, right, top, width } = this.view;
      const y = top + HUD_HEIGHT / 2;
      bar.setPosition(left, top).setSize(width, HUD_HEIGHT);
      line.setPosition(left, top + HUD_HEIGHT).setSize(width, 3);
      barHit.setPosition(left, top).setSize(width, HUD_HEIGHT);
      this.coinsLabel.setPosition(left + 40, y);
      heart.setPosition(left + 222, y);
      this.hpText.setPosition(left + 252, y);
      this.waveButton.setPosition(right - 140, y);
      this.speedButton.setPosition(right - 350, y);
      pause.setPosition(right - 460, y);
      const abilitiesEnd = this.sim.abilities.length > 0 ? ABILITY_X + (this.sim.abilities.length - 1) * ABILITY_STEP + 40 : 380;
      this.waveText.setPosition((left + abilitiesEnd + right - 510) / 2, y);
    });
    this.createAbilityBar();
  }

  // --- Abilities -------------------------------------------------------------

  /** Round ability buttons inside the HUD bar, so they never cover the map. */
  private createAbilityBar(): void {
    const radius = 29;
    for (const ability of this.sim.abilities) {
      const container = this.add.container(0, 0).setDepth(DEPTH.hud);
      const bg = this.add.circle(0, 0, radius, COLORS.panel, 0.94);
      const icon = this.add.graphics();
      drawAbilityIcon(icon, ability.id, 0, 0);
      icon.setScale(0.75);
      const overlay = this.add.graphics();
      const ring = this.add.graphics();
      const timer = this.add
        .text(0, 0, '', { fontFamily: FONT_SANS, fontSize: '24px', color: COLORS.text, stroke: '#000000', strokeThickness: 5 })
        .setOrigin(0.5);
      const size = Math.max(radius * 2, MIN_TOUCH);
      const hit = this.add.zone(0, 0, size, size).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
        event.stopPropagation();
        this.toggleAbility(ability);
      });
      container.add([bg, icon, overlay, ring, timer, hit]);
      this.abilityViews.push({ ability, container, overlay, ring, timer, radius });
    }
    this.layoutHud.push(() => {
      this.abilityViews.forEach((view, i) => view.container.setPosition(this.view.left + ABILITY_X + i * ABILITY_STEP, this.view.top + HUD_HEIGHT / 2));
    });
  }

  private refreshAbilities(): void {
    for (const view of this.abilityViews) {
      const left = this.sim.abilityCooldowns[view.ability.id] ?? 0;
      const ready = left === 0 && this.sim.status === 'running';
      view.overlay.clear();
      if (left > 0) {
        const start = -Math.PI / 2;
        view.overlay.fillStyle(0x000000, 0.62);
        view.overlay.slice(0, 0, view.radius, start, start + Math.PI * 2 * (left / view.ability.cooldown));
        view.overlay.fillPath();
      }
      view.timer.setText(left > 0 ? String(Math.ceil(left)) : '');
      const color = this.aiming === view.ability ? 0xffffff : ready ? COLORS.gold : 0x6b5a3a;
      view.ring.clear().lineStyle(this.aiming === view.ability ? 5 : 3, color).strokeCircle(0, 0, view.radius);
    }
  }

  private toggleAbility(ability: AbilityDefinition): void {
    if (this.sim.isOver || this.paused) return;
    if (this.aiming === ability) {
      sfx.play('click');
      this.cancelAim();
      return;
    }
    const view = this.abilityViews.find((v) => v.ability === ability)!;
    const deny = (text: string) => {
      sfx.play('deny');
      this.floating.show(view.container.x, view.container.y + 60, text, COLORS.danger, 20);
    };
    if (this.sim.status !== 'running') return deny('Erst ab der ersten Welle');
    if ((this.sim.abilityCooldowns[ability.id] ?? 0) > 0) return deny('Noch nicht bereit');
    this.closePopup();
    sfx.play('click');
    this.aiming = ability;
    this.showHint(`${ability.name}: Tippe auf das Ziel`);
  }

  private previewAbility(x: number, y: number): void {
    const radius = this.aiming!.radius;
    this.range.clear();
    this.range.fillStyle(0xf28c28, 0.12).fillCircle(x, y, radius);
    this.range.lineStyle(3, 0xf28c28, 0.7).strokeCircle(x, y, radius);
  }

  private castAbility(point: { x: number; y: number }): void {
    const ability = this.aiming!;
    const result = this.sim.useAbility(ability.id as AbilityId, point);
    this.cancelAim();
    if (!result.ok) sfx.play('deny');
  }

  private cancelAim(): void {
    this.aiming = undefined;
    this.range.clear();
    this.hideHint();
  }

  private abilityEffect(ability: AbilityDefinition, x: number, y: number): void {
    this.cameras.main.shake(200, 0.004);
    this.particles.ring(x, y, ability.radius, ability.id === 'fireArrows' ? 0xf28c28 : 0xd7ccc8);
    const scatter = (count: number, draw: (px: number, py: number) => void) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.sqrt(Math.random()) * ability.radius;
        draw(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance);
      }
    };
    switch (ability.id) {
      case 'rockfall':
        sfx.play('baseHit');
        scatter(9, (px, py) => this.particles.burst(px, py, 0x8a8378, 7, 170, 5, 0.6));
        break;
      case 'fireArrows':
        sfx.play('fire');
        scatter(14, (px, py) => this.particles.burst(px, py, Math.random() < 0.5 ? 0xf28c28 : 0xffd54f, 5, 120, 3.5, 0.7));
        break;
      case 'portcullis': {
        sfx.play('baseHit');
        const size = ability.radius * 1.5;
        const g = this.add.graphics().setDepth(DEPTH.effects);
        g.lineStyle(7, 0x5d5d5d);
        for (let i = 0; i <= 5; i++) {
          const offset = -size / 2 + (size / 5) * i;
          g.lineBetween(x + offset, y - size / 2, x + offset, y + size / 2);
          g.lineBetween(x - size / 2, y + offset, x + size / 2, y + offset);
        }
        this.tweens.add({ targets: g, alpha: 0, delay: (ability.stun ?? 1) * 600, duration: (ability.stun ?? 1) * 400, onComplete: () => g.destroy() });
        scatter(8, (px, py) => this.particles.burst(px, py, 0x9e9e9e, 6, 140, 4, 0.5));
        break;
      }
    }
  }

  private refreshHud(): void {
    this.coinsLabel.setAmount(this.sim.coins);
    this.hpText.setText(`${this.sim.baseHp}/${this.sim.maxBaseHp}`);
    this.waveText.setText(`Welle ${this.sim.wave}/${this.sim.totalWaves}`);
    this.waveButton.setLabel(this.sim.wave === 0 ? 'Erste Welle ▶' : 'Nächste Welle ▶');
    this.waveButton.setEnabled(this.sim.canStartWave);
  }

  private showHint(text: string): void {
    this.hint?.destroy();
    this.hint = this.add
      .text(GAME_WIDTH * 0.7, this.view.bottom - 30, text, {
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
    if (this.aiming) {
      this.castAbility(slot);
      return;
    }
    if (this.rallyFor) {
      this.cancelRally();
      return;
    }
    const tower = this.sim.towerAt(slot.id);
    this.closePopup();
    if (tower) this.openTowerPanel(slot, tower);
    else this.openBuildMenu(slot);
  }

  /** Places a popup above or below the slot, fully on screen and clear of the HUD. */
  private popupPosition(slot: BuildSlot, width: number, height: number): { x: number; y: number } {
    const { left, right, top, bottom } = this.view;
    const x = Phaser.Math.Clamp(slot.x, left + width / 2 + 12, right - width / 2 - 12);
    const above = slot.y - SLOT_RADIUS - 24 - height / 2;
    const below = slot.y + SLOT_RADIUS + 24 + height / 2;
    const y = above - height / 2 > top + HUD_HEIGHT + 8 ? above : below;
    return { x, y: Math.min(y, bottom - height / 2 - 8) };
  }

  private openBuildMenu(slot: BuildSlot): void {
    const towers = towersForEra(this.era, this.troops);
    const cardW = 150;
    const cardH = 168;
    const gap = 12;
    const columns = Math.min(4, towers.length);
    const rows = Math.ceil(towers.length / columns);
    const width = columns * cardW + (columns - 1) * gap;
    const height = rows * cardH + (rows - 1) * gap;
    const { x, y } = this.popupPosition(slot, width, height);

    const popup = this.add.container(x, y).setDepth(DEPTH.menu);
    this.markSlot(slot);

    const cards = towers.map((id, i) => {
      const type = TOWERS[id];
      const cost = buildCost(type);
      const row = Math.floor(i / columns);
      const inRow = Math.min(columns, towers.length - row * columns);
      // Centre a shorter last row.
      const rowOffset = ((columns - inRow) * (cardW + gap)) / 2;
      const cx = -width / 2 + cardW / 2 + (i % columns) * (cardW + gap) + rowOffset;
      const cy = -height / 2 + cardH / 2 + row * (cardH + gap);
      const card = this.add.container(cx, cy);
      const bg = this.add.rectangle(0, 0, cardW, cardH, COLORS.panel, 0.96).setStrokeStyle(3, COLORS.gold);
      const icon = this.add.graphics();
      drawTower(icon, id, 0, -44, 1.05);
      const name = this.add.text(0, 6, type.name, { fontFamily: FONT_SANS, fontSize: '20px', color: COLORS.text }).setOrigin(0.5);
      const kind = this.add
        .text(0, 34, type.troop ? 'Truppen' : DAMAGE_TYPE_NAMES[type.damageType], { fontFamily: FONT_SANS, fontSize: '18px', color: COLORS.textMuted })
        .setOrigin(0.5);
      const costText = this.add.text(0, 62, `${cost}`, { fontFamily: FONT_SANS, fontSize: '28px', color: COLORS.textGold }).setOrigin(0.5);
      const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.previewRange(slot, this.sim.rangeOf(type.levels[0]!.range)));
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
    this.previewRange(slot, this.sim.towerRange(tower));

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
    const parts = stats.troops
      ? [`${stats.troops.count} ${tower.type.troop!.name}`, `Leben ${this.sim.soldierHp(tower)}`, `Schaden ${this.sim.towerDamage(tower)}`]
      : [
          `Schaden ${this.sim.towerDamage(tower)}`,
          `Reichweite ${this.sim.towerRange(tower)}`,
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
    const targeting: Button = isBarracks(tower.type)
      ? new Button(this, {
          x: 0,
          y: buttonY,
          width: buttonW,
          height: 84,
          fontSize: 20,
          label: 'Sammel-\npunkt',
          onPress: () => this.startRally(slot),
        })
      : new Button(this, {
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

  // --- Rally points ----------------------------------------------------------

  private startRally(slot: BuildSlot): void {
    const tower = this.sim.towerAt(slot.id);
    if (!tower) return;
    this.closePopup();
    this.rallyFor = slot;
    this.previewRange(slot, this.sim.towerRange(tower));
    this.showHint('Tippe auf den Weg, um den Sammelpunkt zu setzen');
  }

  private placeRally(slot: BuildSlot, point: { x: number; y: number }): void {
    const result = this.sim.setRally(slot.id, point);
    if (!result.ok) {
      sfx.play('deny');
      const message = result.reason === 'outOfRange' ? 'Außer Reichweite' : 'Nur auf dem Weg';
      this.floating.show(point.x, point.y - 20, message, COLORS.danger, 24);
      return;
    }
    sfx.play('click');
    this.particles.ring(result.point.x, result.point.y, ENGAGE_RADIUS, 0x64b5f6);
    this.cancelRally();
  }

  private cancelRally(): void {
    this.rallyFor = undefined;
    this.range.clear();
    this.hideHint();
  }

  private closePopup(): void {
    if (this.rallyFor) this.cancelRally();
    if (this.aiming) this.cancelAim();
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
    const blocker = addBlocker(this);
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
      new Button(this, { x: cx - 125, y: cy + 90, width: 220, height: 76, label: 'Neustart', onPress: () => this.restart() }),
      new Button(this, { x: cx + 125, y: cy + 90, width: 220, height: 76, label: 'Karte', onPress: () => this.scene.start('Levels') }),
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
      if (tower.rally) drawRallyFlag(g, tower.rally.x + 22, tower.rally.y, tower.type.troop!.color, 0.85);
    }
  }

  private drawUnits(): void {
    const g = this.units.clear();
    let boss: Enemy | undefined;
    const now = this.time.now / 1000;
    for (const enemy of this.sim.enemies) {
      drawEnemy(g, enemy);
      if (enemy.type.boss) boss = enemy;
      const r = enemy.type.radius;
      if (enemy.stunLeft > 0) {
        // Little stars circling the head.
        for (let k = 0; k < 3; k++) {
          const a = now * 5 + (k * Math.PI * 2) / 3;
          g.fillStyle(0xffd54f).fillCircle(enemy.x + Math.cos(a) * r * 0.8, enemy.y - r - 6 + Math.sin(a) * 3, 2.5);
        }
      }
      if (enemy.burn) {
        const flicker = Math.sin(now * 20 + enemy.id) * 3;
        g.fillStyle(0xf28c28, 0.9).fillTriangle(enemy.x - 6, enemy.y - r * 0.3, enemy.x + 6, enemy.y - r * 0.3, enemy.x, enemy.y - r - 8 - flicker);
        g.fillStyle(0xffd54f, 0.9).fillTriangle(enemy.x - 3, enemy.y - r * 0.3, enemy.x + 3, enemy.y - r * 0.3, enemy.x, enemy.y - r - flicker);
      }
    }
    for (const soldier of this.sim.soldiers) {
      if (soldier.respawnLeft > 0) continue;
      const tower = this.sim.towers.find((t) => t.id === soldier.towerId);
      if (!tower) continue;
      drawSoldier(g, tower.type.id, soldier.x, soldier.y, tower.type.troop!.color, soldier.hp / soldier.maxHp);
    }
    for (const p of this.sim.projectiles) {
      switch (TOWERS[p.towerType].projectile) {
        case 'spear': {
          const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
          g.lineStyle(3, 0xd7c9a8).lineBetween(p.x - Math.cos(angle) * 22, p.y - Math.sin(angle) * 22, p.x, p.y);
          break;
        }
        case 'fire':
          g.fillStyle(0xe25822, 0.35).fillCircle(p.x, p.y, 11);
          g.fillStyle(0xffd54f).fillCircle(p.x, p.y, 6);
          break;
        case 'arrow':
        case 'bolt': {
          const angle = Math.atan2(p.ty - p.y, p.tx - p.x);
          const length = TOWERS[p.towerType].projectile === 'bolt' ? 16 : 20;
          const color = TOWERS[p.towerType].projectile === 'bolt' ? 0x5c5c66 : 0xd7c9a8;
          g.lineStyle(TOWERS[p.towerType].projectile === 'bolt' ? 4 : 2, color);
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
    if (boss) {
      // Boss health bar below the HUD.
      const w = 420;
      const y = this.view.top + HUD_HEIGHT + 22;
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
      case 'rallyMoved':
        this.drawTowers();
        break;
      case 'soldierSpawned':
        this.particles.burst(event.soldier.x, event.soldier.y, 0x64b5f6, 6, 80, 2.5);
        break;
      case 'soldierDied':
        this.particles.burst(event.soldier.x, event.soldier.y, 0x90a4ae, 10, 120, 3);
        sfx.play('baseHit');
        break;
      case 'abilityUsed':
        this.abilityEffect(event.ability, event.x, event.y);
        break;
      case 'towerSold':
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y, 0x9b7a4d, 14, 140, 4);
        this.floating.show(event.tower.x, event.tower.y - 30, `+${event.refund}`, COLORS.textGold, 26);
        sfx.play('sell');
        break;
      case 'towerFired':
        sfx.play(event.tower.type.sound);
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
        const boss = this.sim.level.waves[event.wave - 1]!.groups.map((g) => ENEMIES[g.enemy]).find((e) => e.boss);
        this.banner(boss ? `Welle ${event.wave} · Achtung, ${boss.name}!` : `Welle ${event.wave}`);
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

  private restart(): void {
    this.scene.restart({ levelIndex: this.levelIndex });
  }

  private showResult(won: boolean): void {
    this.closePopup();
    this.hideHint();

    const save = loadGame();
    const result = recordResult(save, this.sim.level, {
      won,
      baseHp: this.sim.baseHp,
      maxBaseHp: this.sim.maxBaseHp,
      wavesCleared: won ? this.sim.totalWaves : Math.max(0, this.sim.wave - 1),
    });
    saveGame(save);

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = addBlocker(this);
    const panel = this.add.rectangle(cx, cy, 700, 420, COLORS.panel).setStrokeStyle(4, COLORS.gold);
    const title = this.add
      .text(cx, cy - 150, won ? 'Sieg!' : 'Die Bastion ist gefallen', {
        fontFamily: FONT_SERIF,
        fontSize: won ? '64px' : '44px',
        color: won ? COLORS.textGold : COLORS.danger,
      })
      .setOrigin(0.5);
    const stars = this.add
      .text(cx, cy - 78, won ? starsText(result.stars) : '', { fontFamily: FONT_SANS, fontSize: '52px', color: COLORS.textGold })
      .setOrigin(0.5);
    const text = this.add
      .text(cx, cy + 6, this.resultText(won, result), { fontFamily: FONT_SANS, fontSize: '24px', color: COLORS.text, align: 'center' })
      .setOrigin(0.5);

    const hasNext = won && this.levelIndex + 1 < LEVELS.length;
    const buttonY = cy + 136;
    const button = (x: number, label: string, onPress: () => void) => new Button(this, { x, y: buttonY, width: 200, height: 76, label, onPress });
    const buttons = [
      button(cx - 215, 'Nochmal', () => this.restart()),
      button(cx, 'Bastion', () => this.scene.start('Base')),
      hasNext
        ? button(cx + 215, 'Weiter ▶', () => this.scene.start('Game', { levelIndex: this.levelIndex + 1 }))
        : button(cx + 215, 'Karte', () => this.scene.start('Levels')),
    ];
    this.add.container(0, 0, [blocker, panel, title, stars, text, ...buttons]).setDepth(DEPTH.overlay);
  }

  private resultText(won: boolean, result: RecordedResult): string {
    const reward = `+${result.reward} Coins für die Bastion`;
    if (!won) {
      const lines = [`In Welle ${this.sim.wave} von ${this.sim.totalWaves}`];
      if (result.reward > 0) lines.push(reward);
      lines.push('Tipp: Baue die Bastion aus, um stärker zu werden.');
      return lines.join('\n');
    }
    const lines = [`Basis: ${this.sim.baseHp}/${this.sim.maxBaseHp} Leben`, reward];
    const next = LEVELS[this.levelIndex + 1];
    if (result.firstWin && next) lines.push(`Neues Level freigeschaltet: ${next.name}`);
    else if (!result.firstWin && result.improvedStars) lines.push('Neuer Bestwert!');
    return lines.join('\n');
  }
}

/** The bastion at the end of the route, centred on its gate; looks different in every era. */
function drawBase(g: Phaser.GameObjects.Graphics, era: EraId): void {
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
