import Phaser from 'phaser';
import { haptics } from '../audio/haptics';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { loadSettings, updateSettings } from '../settings';
import { addStat, flushStats } from '../stats';
import { ENEMIES } from '../config/enemies';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { BUILDINGS } from '../config/base';
import { LEVELS } from '../config/levels';
import { getEra, type EraId } from '../config/eras';
import { DAMAGE_TYPE_NAMES, TARGET_NAMES, TOWERS, towersForEra } from '../config/towers';
import {
  baseModifiers,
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
import type { AbilityDefinition, AbilityId, BuildSlot, TowerTypeId } from '../core/types';
import { clearRun, loadEndlessRecords, loadGame, loadRun, markTutorialDone, saveEndlessRecord, saveGame, saveRun } from '../storage';
import { endlessLevel, endlessReward } from '../core/endless';
import { TUTORIAL_ABILITY, TUTORIAL_LEVEL, TUTORIAL_STEPS } from '../config/tutorial';
import { TutorialProgress, type TutorialSignal } from '../core/tutorial';
import { Button } from '../ui/Button';
import { addPanel } from '../ui/Panel';
import {
  ART,
  drawAbilityIcon,
  drawBase,
  drawEnemy,
  drawEnemyHealth,
  drawEnemyStatus,
  drawLevelPips,
  drawPortcullis,
  drawProjectile,
  drawRallyFlag,
  drawSoldier,
  drawSoldierHealth,
  drawTower,
  IMPACT_COLORS,
} from '../ui/draw';
import { FloatingTexts, Particles } from '../ui/effects';
import { BUTTON, css, FONT_SANS, fontPx, MIN_TOUCH, SCRIM, SIGNAL, TYPE, UI } from '../ui/theme';
import { attachViewport, computeView, type View } from '../ui/viewport';
import { Bastion3D } from '../ui/bastion3d';
import { addSpriteImage, addSpriteTiles, ensureEraSprites, findIcon, findSprite, SpriteLayer } from '../ui/sprites';
import { SPRITE_SCALE, type ResolvedSprite } from '../ui/spriteFrames';
import { GROUND_TILE, LANE_PIECES, lanePieces, scatterDecorations } from '../ui/mapLayout';
import { addBlocker, CoinLabel, starsText, useEraTheme } from '../ui/widgets';

const HUD_HEIGHT = 72;
/** Ability buttons in the HUD bar: x of the first one and spacing. */
const ABILITY_X = 410;
const ABILITY_STEP = 70;
/** From six abilities on, the buttons shrink and move closer so the bar still fits beside Pause. */
const ABILITY_COMPACT = { x: 395, step: 58, radius: 26 };
/** Auto mode: game seconds between a beaten wave and the next one. */
const AUTO_WAVE_DELAY = 2;
const SLOT_RADIUS = 30;
/** How far the map continues beyond the play area, so wide and tall screens show no bars. */
const MAP_MARGIN = 2000;
const SPEEDS = [1, 2] as const;

const DEPTH = { map: 0, slots: 3, towers: 4, units: 5, range: 6, effects: 7, hud: 10, menu: 20, overlay: 100 };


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
  /** Continue the saved run of this level instead of starting fresh. */
  private resume = false;
  /** Playing the tutorial instead of a campaign level. */
  private isTutorial = false;
  /** The era of an endless run, if this is one. */
  private endlessEra?: EraId;
  /** The endless record when the run started. */
  private endlessBest = 0;
  private tutorial?: TutorialProgress;
  private tutorialMarker?: Phaser.GameObjects.Graphics;
  /** The last run state written to storage, to write only on change. */
  private savedRun = '';
  /** Fewer effects: no damage numbers and no camera shake. */
  private reducedEffects = false;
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
  private towerSprites!: SpriteLayer;
  private unitSprites!: SpriteLayer;
  /** Last x of each unit, to face sprites the way they walk. */
  /** Last x and facing per unit (enemy ids even, soldier ids odd), reused every frame. */
  private lastX = new Map<number, { x: number; left: boolean }>();
  private seenUnits = new Set<number>();
  private baseView!: Phaser.GameObjects.Container;
  /** Route including its lead-in from outside the screen. */
  private mapPoints: { x: number; y: number }[] = [];
  private mapLayer?: Phaser.GameObjects.Container;
  private readonly slotViews = new Map<string, Phaser.GameObjects.Image | Phaser.GameObjects.Arc>();
  private bastion?: Bastion3D;
  private particles!: Particles;
  private floating!: FloatingTexts;
  private coinsLabel!: CoinLabel;
  private hpText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private waveButton!: Button;
  private speedButton!: Button;
  private autoButton?: Button;
  private autoWaves = false;
  /** Auto mode: seconds of game time until the next wave starts by itself. */
  private autoWaveIn?: number;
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

  init(data: { levelIndex?: number; resume?: boolean; tutorial?: boolean; endless?: EraId }): void {
    // An endless run plays on the map of its era's last level.
    const endlessBase = data.endless ? LEVELS.findLastIndex((l) => l.era === data.endless) : -1;
    this.endlessEra = endlessBase >= 0 ? data.endless : undefined;
    this.levelIndex = Phaser.Math.Clamp(endlessBase >= 0 ? endlessBase : (data.levelIndex ?? 0), 0, LEVELS.length - 1);
    this.resume = data.resume ?? false;
    this.isTutorial = data.tutorial ?? false;
  }

  create(): void {
    // Scenes are reused on restart, so all state is reset here.
    const save = loadGame();
    const level = this.isTutorial ? TUTORIAL_LEVEL : this.endlessEra ? endlessLevel(LEVELS[this.levelIndex]!) : LEVELS[this.levelIndex]!;
    this.endlessBest = this.endlessEra ? (loadEndlessRecords()[this.endlessEra] ?? 0) : 0;
    useEraTheme(this, level.era);
    this.era = save.era;
    this.troops = troopsUnlocked(save);
    this.rallyFor = undefined;
    this.aiming = undefined;
    this.abilityViews = [];
    // The tutorial plays without campaign bonuses, with the ability it teaches.
    const modifiers = this.isTutorial
      ? { ...baseModifiers(), abilities: [TUTORIAL_ABILITY] }
      : modifiersFor(save, BUILDINGS, RESEARCH, Object.values(ABILITIES));
    const catalog = { enemies: ENEMIES, towers: TOWERS, abilities: ABILITIES };
    const run = this.resume && !this.isTutorial ? loadRun() : undefined;
    this.sim = run?.levelId === level.id ? Game.restore(level, catalog, modifiers, run) : new Game(level, catalog, modifiers);
    // Only one run is kept: starting a level replaces any other saved run. The tutorial leaves it alone.
    if (!this.isTutorial && (!run || run.levelId !== level.id)) clearRun();
    this.tutorial = undefined;
    this.tutorialMarker = undefined;
    this.savedRun = '';
    this.reducedEffects = loadSettings().reducedEffects;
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
    // Sprites sit just below the graphics, which add pips, flags and status markers on top.
    this.towerSprites = new SpriteLayer(this, DEPTH.towers - 0.1);
    this.unitSprites = new SpriteLayer(this, DEPTH.units - 0.1);
    this.lastX = new Map();
    this.seenUnits = new Set();
    this.towerGraphics = this.add.graphics().setDepth(DEPTH.towers);
    this.units = this.add.graphics().setDepth(DEPTH.units);
    ensureEraSprites(this, this.sim.level.era, () => {
      this.drawMapArt();
      this.drawSlotArt();
      this.drawTowers();
    });
    // A resumed run starts with towers already standing.
    this.drawTowers();
    this.range = this.add.graphics().setDepth(DEPTH.range);
    this.particles = new Particles(this, DEPTH.effects);
    this.floating = new FloatingTexts(this, DEPTH.effects);
    this.createHud();
    if (this.isTutorial) {
      this.hintStage = 2;
      this.tutorial = new TutorialProgress(TUTORIAL_STEPS);
      this.tutorialMarker = this.add.graphics().setDepth(DEPTH.hud + 1);
      this.showTutorialStep();
    } else if (this.levelIndex === 0 && this.sim.wave === 0 && this.sim.towers.length === 0) {
      this.showHint('Tippe auf einen Bauplatz, um einen Turm zu bauen');
    } else {
      this.hintStage = 2;
    }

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

    // Escape always opens the pause menu, a second press continues.
    const onEscape = () => (this.pauseMenu ? this.closePauseMenu() : this.openPauseMenu());
    this.input.keyboard?.on('keydown-ESC', onEscape);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard?.off('keydown-ESC', onEscape));

    // Pause automatically when the app goes to the background (home button, call, tab switch).
    const onVisibility = () => {
      if (!document.hidden) return;
      this.persistRun();
      flushStats();
      if (this.sim.status === 'running') this.openPauseMenu();
    };
    document.addEventListener('visibilitychange', onVisibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => flushStats());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => document.removeEventListener('visibilitychange', onVisibility));
  }

  update(_time: number, delta: number): void {
    if (!this.paused) {
      const speed = SPEEDS[this.speedIndex]!;
      // Fixed simulation steps; clamp long frames (slow device) to avoid a spiral of death.
      this.accumulator += Math.min(delta / 1000, 0.25) * speed;
      if (this.sim.status === 'running') addStat('playSeconds', Math.min(delta / 1000, 0.25));
      while (this.accumulator >= TICK) {
        for (const event of this.sim.update(TICK)) this.handleEvent(event);
        this.accumulator -= TICK;
      }
      this.updateAutoWave(Math.min(delta / 1000, 0.25) * speed);
      this.particles.update(Math.min(delta / 1000, 0.1));
      this.persistRun();
    }
    this.bastion?.update(delta);
    this.drawUnits();
    this.drawTutorialMarker();
    this.refreshHud();
    this.refreshAbilities();
    this.refreshPopup?.();
  }

  // --- Map -----------------------------------------------------------------

  private drawMap(): void {
    const theme = getEra(this.sim.level.era).theme;
    // The route enters from far outside the screen.
    const route = this.sim.level.path;
    const [first, second] = [route[0]!, route[1]!];
    const length = Math.hypot(first.x - second.x, first.y - second.y);
    const points = [
      { x: first.x + ((first.x - second.x) / length) * MAP_MARGIN, y: first.y + ((first.y - second.y) / length) * MAP_MARGIN },
      ...route,
    ];
    this.mapPoints = points;
    this.drawMapArt();

    const end = points.at(-1)!;
    this.baseView = this.add.container(end.x + 40, end.y).setDepth(DEPTH.towers);
    const sprite = findSprite(this, this.sim.level.era, 'base', 'bastion');
    let fallback: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics;
    if (sprite) fallback = addSpriteImage(this, sprite, 0, 0);
    else drawBase((fallback = this.add.graphics()), this.sim.level.era);
    this.baseView.add(fallback);
    // The live 3D bastion replaces the picture once three.js and the model are loaded.
    const before = points.at(-2)!;
    const segment = Math.hypot(end.x - before.x, end.y - before.y) || 1;
    const [dx, dy] = [(end.x - before.x) / segment, (end.y - before.y) / segment];
    Bastion3D.create(this, this.sim.level.era, dx, dy, theme)
      .then((bastion) => {
        if (!this.sys.isActive() || this.bastion !== undefined) return bastion.destroy();
        this.bastion = bastion;
        fallback.destroy();
        // The gate sits where the path ends, so the road runs into it, but the bastion stays on screen.
        const { bounds } = bastion;
        const gateX = Phaser.Math.Clamp(end.x + dx * 18, 12 - bounds.left, GAME_WIDTH - 12 - bounds.right);
        const gateY = Phaser.Math.Clamp(end.y + dy * 18, 84 - bounds.top, GAME_HEIGHT - 12 - bounds.bottom);
        this.baseView.setPosition(gateX + bastion.offset.x, gateY + bastion.offset.y).add(bastion.image);
        bastion.setHealth(this.sim.baseHp / this.sim.maxBaseHp);
      })
      .catch((error: unknown) => console.warn('3D bastion unavailable, keeping the picture', error));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.bastion?.destroy();
      this.bastion = undefined;
    });
  }

  /**
   * Ground, decorations and lane: sprites where the era's atlas has them
   * (DESIGN.md 7.5), else the code graphics. Drawn again when an atlas arrives.
   */
  private drawMapArt(): void {
    this.mapLayer?.destroy();
    const layer = (this.mapLayer = this.add.container(0, 0).setDepth(DEPTH.map));
    const era = this.sim.level.era;
    const theme = getEra(era).theme;
    const points = this.mapPoints;
    const fullPath = new Path(points);
    const ground = this.mapSprite('ground');
    if (ground) {
      // The map continues beyond the 1280×720 play area so wide and tall screens show no bars.
      const start = -Math.ceil(MAP_MARGIN / GROUND_TILE) * GROUND_TILE;
      layer.add(addSpriteTiles(this, ground, start, start, GAME_WIDTH - 2 * start, GAME_HEIGHT - 2 * start));
      const small = this.mapSprite('decoSmall');
      const large = this.mapSprite('decoLarge');
      const area = { width: GAME_WIDTH, height: GAME_HEIGHT };
      for (const deco of scatterDecorations(7 + this.levelIndex * 101, fullPath, this.sim.level.slots, area)) {
        const sprite = deco.large ? large : small;
        if (sprite) layer.add(addSpriteImage(this, sprite, deco.x, deco.y, 1, Math.floor(deco.pick * sprite.frames.length)));
      }
    } else {
      const g = this.add.graphics();
      layer.add(g);
      g.fillStyle(theme.grass).fillRect(-MAP_MARGIN, -MAP_MARGIN, GAME_WIDTH + 2 * MAP_MARGIN, GAME_HEIGHT + 2 * MAP_MARGIN);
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
        } else if (i % 7 === 0) g.fillStyle(ART.pebble, 0.8).fillCircle(x, y, 3 + rand() * 4);
        else g.fillStyle(theme.grassDark, 0.9).fillEllipse(x, y, 10 + rand() * 18, 5 + rand() * 6);
      }
    }

    const pieces = lanePieces(points);
    const tiles = new Map(LANE_PIECES.map((id) => [id, this.mapSprite(id)]));
    if (pieces && [...tiles.values()].every(Boolean)) {
      for (const piece of pieces) {
        const image = addSpriteImage(this, tiles.get(piece.id)!, piece.x, piece.y).setOrigin(0);
        const crop = piece.crop;
        if (crop) image.setCrop(crop.x / SPRITE_SCALE, crop.y / SPRITE_SCALE, crop.w / SPRITE_SCALE, crop.h / SPRITE_SCALE);
        layer.add(image);
      }
      return;
    }
    const g = this.add.graphics();
    layer.add(g);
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
  }

  /**
   * A map piece from the level era's own atlas. Map art is never borrowed from an earlier era:
   * its colours belong to that era's theme, so eras without their own pieces draw the code graphics.
   */
  private mapSprite(id: string): ResolvedSprite | undefined {
    const found = findSprite(this, this.sim.level.era, 'map', id);
    return found?.era === this.sim.level.era ? found : undefined;
  }

  /** The building spots: the era's plinth sprite, else a ring. Drawn again when an atlas arrives. */
  private drawSlotArt(): void {
    for (const view of this.slotViews.values()) view.destroy();
    this.slotViews.clear();
    const sprite = this.mapSprite('slot');
    for (const slot of this.sim.level.slots) {
      const view = sprite
        ? addSpriteImage(this, sprite, slot.x, slot.y)
        : this.add.circle(slot.x, slot.y, SLOT_RADIUS, SIGNAL.shadow, 0.22).setStrokeStyle(3, UI.accent, 0.7);
      this.slotViews.set(slot.id, view.setDepth(DEPTH.slots));
    }
  }

  private createSlots(): void {
    this.drawSlotArt();
    for (const slot of this.sim.level.slots) {
      // Hover (mouse only) lifts the plinth a little; the selection ring comes from markSlot().
      const hover = (on: boolean) => {
        const view = this.slotViews.get(slot.id);
        view?.setScale((view instanceof Phaser.GameObjects.Image ? SPRITE_SCALE : 1) * (on ? 1.08 : 1));
      };
      this.add
        .zone(slot.x, slot.y, MIN_TOUCH, MIN_TOUCH)
        .setDepth(DEPTH.slots)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.onSlotPressed(slot))
        .on('pointerover', () => hover(true))
        .on('pointerout', () => hover(false));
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
    const bar = this.add.rectangle(0, 0, 10, HUD_HEIGHT, UI.panel, 0.92).setOrigin(0).setDepth(DEPTH.hud);
    const line = this.add.rectangle(0, 0, 10, 3, UI.border).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    // Swallow taps on the bar so they don't reach the map.
    const barHit = this.add.zone(0, 0, 10, HUD_HEIGHT).setOrigin(0).setDepth(DEPTH.hud).setInteractive();

    const style = { fontFamily: FONT_SANS, fontSize: fontPx('h3'), color: UI.text };
    this.coinsLabel = new CoinLabel(this, 0, 0).setDepth(DEPTH.hud);

    const heartSprite = findIcon(this, 'heart');
    const heart = heartSprite ? addSpriteImage(this, heartSprite, 0, 0) : this.add.graphics();
    if (!heartSprite) (heart as Phaser.GameObjects.Graphics).fillStyle(SIGNAL.hp).fillCircle(-8, -6, 9).fillCircle(8, -6, 9).fillTriangle(-17, -2, 17, -2, 0, 16);
    heart.setDepth(DEPTH.hud);
    this.hpText = this.add.text(0, 0, '', style).setOrigin(0, 0.5).setDepth(DEPTH.hud);

    this.waveText = this.add
      .text(0, 0, '', { ...style, fontFamily: UI.fontTitle, color: UI.textAccent })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    const pause = new Button(this, {
      x: 820,
      y: HUD_HEIGHT / 2,
      width: this.abilityLayout.compact ? 84 : 100,
      height: BUTTON.S,
      label: 'Pause',
      fontSize: TYPE.body,
      onPress: () => this.openPauseMenu(),
    }).setDepth(DEPTH.hud);

    this.speedButton = new Button(this, {
      x: 930,
      y: HUD_HEIGHT / 2,
      width: 84,
      height: BUTTON.S,
      label: '1×',
      onPress: () => {
        this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
        this.speedButton.setLabel(`${SPEEDS[this.speedIndex]}×`);
        this.tutorialSignal('speedChanged');
      },
    }).setDepth(DEPTH.hud);

    // The tutorial explains the wave button step by step, so it has no auto mode.
    if (!this.isTutorial) {
      this.autoButton = new Button(this, {
        x: GAME_WIDTH - 265,
        y: HUD_HEIGHT / 2,
        width: 84,
        height: BUTTON.S,
        label: 'Auto',
        fontSize: TYPE.body,
        onPress: () => {
          this.autoWaves = updateSettings({ autoWaves: !this.autoWaves }).autoWaves;
          this.autoButton!.setToggled(this.autoWaves);
        },
      }).setDepth(DEPTH.hud);
    }
    this.autoWaves = !!this.autoButton && loadSettings().autoWaves;
    this.autoButton?.setToggled(this.autoWaves);

    this.waveButton = new Button(this, {
      x: GAME_WIDTH - 115,
      y: HUD_HEIGHT / 2,
      width: 200,
      height: BUTTON.S,
      label: '',
      fontSize: TYPE.body,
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
      this.waveButton.setPosition(right - 115, y);
      this.autoButton?.setPosition(right - 265, y);
      this.speedButton.setPosition(right - (this.autoButton ? 358 : 350), y);
      pause.setPosition(right - (this.abilityLayout.compact ? 445 : 460), y);
      const { x: abilityX, step } = this.abilityLayout;
      const abilitiesEnd = this.sim.abilities.length > 0 ? abilityX + (this.sim.abilities.length - 1) * step + 40 : 380;
      // Four or more abilities leave no room in the bar: the wave count moves under the wave button.
      if (this.sim.abilities.length > 3) this.waveText.setPosition(right - 115, top + HUD_HEIGHT + 26).setFontSize(fontPx('body')).setStroke(css(SIGNAL.shadow), 4);
      else this.waveText.setPosition((left + abilitiesEnd + right - 510) / 2, y);
    });
    this.createAbilityBar();
  }

  /**
   * Auto mode: once a wave is beaten and the field is empty, the next one starts after a short
   * pause, so the banner can be read and a tower placed. The first wave still waits for the player.
   */
  private updateAutoWave(seconds: number): void {
    const ready = this.autoWaves && this.sim.wave > 0 && this.sim.isCalm && this.sim.canStartWave;
    if (!ready) {
      this.autoWaveIn = undefined;
      return;
    }
    this.autoWaveIn = (this.autoWaveIn ?? AUTO_WAVE_DELAY) - seconds;
    if (this.autoWaveIn > 0) return;
    this.autoWaveIn = undefined;
    this.sim.startNextWave();
  }

  // --- Abilities -------------------------------------------------------------

  /** Where the round ability buttons sit in the HUD bar. */
  private get abilityLayout(): { x: number; step: number; radius: number; compact: boolean } {
    if (this.sim.abilities.length > 5) return { ...ABILITY_COMPACT, compact: true };
    return { x: ABILITY_X, step: ABILITY_STEP, radius: 29, compact: false };
  }

  /** Round ability buttons inside the HUD bar, so they never cover the map. */
  private createAbilityBar(): void {
    const { radius } = this.abilityLayout;
    for (const ability of this.sim.abilities) {
      const container = this.add.container(0, 0).setDepth(DEPTH.hud);
      const bg = this.add.circle(0, 0, radius, UI.panel, 0.94);
      const abilitySprite = findSprite(this, this.sim.level.era, 'ability', ability.id);
      const icon = abilitySprite ? addSpriteImage(this, abilitySprite, 0, 0) : this.add.graphics();
      if (!abilitySprite) drawAbilityIcon(icon as Phaser.GameObjects.Graphics, ability.id, 0, 0);
      icon.setScale(icon.scale * 0.75);
      const overlay = this.add.graphics();
      const ring = this.add.graphics();
      const timer = this.add
        .text(0, 0, '', { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text, stroke: css(SIGNAL.shadow), strokeThickness: 5 })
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
      this.abilityViews.forEach((view, i) => view.container.setPosition(this.view.left + this.abilityLayout.x + i * this.abilityLayout.step, this.view.top + HUD_HEIGHT / 2));
    });
  }

  private refreshAbilities(): void {
    for (const view of this.abilityViews) {
      const left = this.sim.abilityCooldowns[view.ability.id] ?? 0;
      const ready = left === 0 && this.sim.status === 'running';
      view.overlay.clear();
      if (left > 0) {
        const start = -Math.PI / 2;
        view.overlay.fillStyle(SIGNAL.shadow, 0.62);
        view.overlay.slice(0, 0, view.radius, start, start + Math.PI * 2 * (left / view.ability.cooldown));
        view.overlay.fillPath();
      }
      view.timer.setText(left > 0 ? String(Math.ceil(left)) : '');
      const color = this.aiming === view.ability ? SIGNAL.highlight : ready ? UI.accent : UI.accentDim;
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
      this.floating.show(view.container.x, view.container.y + 60, text, css(SIGNAL.danger), TYPE.body);
    };
    if (this.sim.status !== 'running') return deny('Erst ab der ersten Welle');
    if ((this.sim.abilityCooldowns[ability.id] ?? 0) > 0) return deny('Noch nicht bereit');
    this.closePopup();
    sfx.play('click');
    this.aiming = ability;
    this.showHint(`${ability.name}: Tippe auf das Ziel`);
    this.tutorialSignal('abilityAiming');
  }

  private previewAbility(x: number, y: number): void {
    const radius = this.aiming!.radius;
    this.range.clear();
    this.range.fillStyle(SIGNAL.target, 0.12).fillCircle(x, y, radius);
    this.range.lineStyle(3, SIGNAL.target, 0.7).strokeCircle(x, y, radius);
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
    this.particles.ring(x, y, ability.radius, ability.id === 'fireArrows' || ability.id === 'powderKeg' || ability.id === 'orbitalLaser' ? ART.flame : ART.ash);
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
        scatter(9, (px, py) => this.particles.burst(px, py, ART.rock, 7, 170, 5, 0.6));
        break;
      case 'fireArrows':
        sfx.play('fire');
        scatter(14, (px, py) => this.particles.burst(px, py, Math.random() < 0.5 ? ART.flame : ART.ember, 5, 120, 3.5, 0.7));
        break;
      case 'powderKeg':
        sfx.play('cannon');
        scatter(16, (px, py) => this.particles.burst(px, py, Math.random() < 0.5 ? ART.flame : ART.ember, 6, 180, 4, 0.7));
        scatter(6, (px, py) => this.particles.burst(px, py, ART.ash, 5, 90, 6, 1));
        break;
      case 'shrapnel':
        sfx.play('cannon');
        scatter(18, (px, py) => this.particles.burst(px, py, Math.random() < 0.6 ? ART.iron : ART.ember, 4, 220, 2.5, 0.45));
        break;
      case 'artillery': {
        sfx.play('cannon');
        // A salvo: the shells land one after another across the area.
        for (let i = 0; i < 6; i++) {
          this.time.delayedCall(i * 90, () => {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * ability.radius * 0.8;
            const px = x + Math.cos(angle) * dist;
            const py = y + Math.sin(angle) * dist;
            this.particles.burst(px, py, Math.random() < 0.5 ? ART.flame : ART.ember, 6, 200, 4, 0.5);
            this.particles.burst(px, py, ART.dust, 6, 120, 6, 0.9);
          });
        }
        break;
      }
      case 'orbitalLaser': {
        sfx.play('laser');
        // A beam from the top of the screen down onto the target, fading out.
        const beam = this.add.graphics().setDepth(DEPTH.effects);
        const top = this.view.top;
        beam.fillStyle(SIGNAL.team, 0.25).fillRect(x - 26, top, 52, y - top);
        beam.fillStyle(0x9ff0ff, 0.85).fillRect(x - 8, top, 16, y - top);
        beam.fillStyle(0xffffff).fillRect(x - 3, top, 6, y - top);
        beam.fillStyle(0x9ff0ff, 0.5).fillEllipse(x, y, ability.radius * 1.4, ability.radius * 0.5);
        this.tweens.add({ targets: beam, alpha: 0, delay: 250, duration: 450, onComplete: () => beam.destroy() });
        scatter(16, (px, py) => this.particles.burst(px, py, Math.random() < 0.5 ? ART.flame : ART.ember, 5, 150, 3.5, 0.7));
        break;
      }
      case 'portcullis': {
        sfx.play('baseHit');
        const g = this.add.graphics().setDepth(DEPTH.effects);
        drawPortcullis(g, x, y, ability.radius * 1.5);
        this.tweens.add({ targets: g, alpha: 0, delay: (ability.stun ?? 1) * 600, duration: (ability.stun ?? 1) * 400, onComplete: () => g.destroy() });
        scatter(8, (px, py) => this.particles.burst(px, py, ART.iron, 6, 140, 4, 0.5));
        break;
      }
    }
  }

  private refreshHud(): void {
    this.coinsLabel.setAmount(this.sim.coins);
    this.hpText.setText(`${this.sim.baseHp}/${this.sim.maxBaseHp}`);
    this.waveText.setText(
      this.endlessEra ? `Welle ${this.sim.wave} · Rekord ${Math.max(this.endlessBest, this.sim.isCalm ? this.sim.wave : this.sim.wave - 1)}` : `Welle ${this.sim.wave}/${this.sim.totalWaves}`,
    );
    this.waveButton.setLabel(this.sim.wave === 0 ? 'Erste Welle ▶' : 'Nächste Welle ▶');
    this.waveButton.setEnabled(this.sim.canStartWave);
  }

  private showHint(text: string): void {
    this.hint?.destroy();
    this.hint = this.add
      .text(this.isTutorial ? GAME_WIDTH / 2 : GAME_WIDTH * 0.7, this.view.bottom - 30, text, {
        fontFamily: FONT_SANS,
        fontSize: fontPx('body'),
        color: UI.text,
        backgroundColor: css(SCRIM, 0.67),
        padding: { x: 14, y: 8 },
        wordWrap: { width: 1000 },
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
  }

  private hideHint(): void {
    this.hint?.destroy();
    this.hint = undefined;
    if (this.tutorial && !this.tutorial.finished && !this.sim.isOver) this.showTutorialStep();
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
    this.tutorialSignal('buildMenu');
    const towers = towersForEra(this.era, this.troops);
    const cardW = 168;
    const cardH = 168;
    const gap = 12;
    // Two wide rows instead of three tall ones once the later eras bring many towers.
    const columns = Math.min(towers.length > 8 ? 6 : 4, towers.length);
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
      const bg = addPanel(this, 0, 0, cardW, cardH);
      const towerSprite = findSprite(this, this.sim.level.era, 'tower', id);
      const icon = towerSprite ? addSpriteImage(this, towerSprite, 0, -44, 1.05) : this.add.graphics();
      if (!towerSprite) drawTower(icon as Phaser.GameObjects.Graphics, id, 0, -44, 1.05);
      const name = this.add.text(0, 6, type.name, { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text }).setOrigin(0.5);
      const kind = this.add
        .text(0, 34, type.troop ? 'Truppen' : DAMAGE_TYPE_NAMES[type.damageType], { fontFamily: FONT_SANS, fontSize: fontPx('small'), color: UI.textMuted })
        .setOrigin(0.5);
      // The damage type as a symbol too (DESIGN.md 7.3), so it does not hang on reading the word.
      const kindSprite = findIcon(this, type.troop ? 'troops' : type.damageType);
      const kindIcon = kindSprite ? [addSpriteImage(this, kindSprite, 0, 34)] : [];
      if (kindSprite) {
        const iconW = 28;
        kind.setOrigin(0, 0.5).setX((iconW - kind.width) / 2);
        kindIcon[0]!.setX(kind.x - iconW / 2 - 2);
      }
      const costText = this.add.text(0, 62, `${cost}`, { fontFamily: FONT_SANS, fontSize: fontPx('h3'), color: UI.textAccent }).setOrigin(0.5);
      const hit = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.previewRange(slot, this.sim.rangeOf(type.levels[0]!.range)));
      hit.on('pointerdown', () => this.tryBuild(slot, id));
      card.add([bg, icon, name, kind, ...kindIcon, costText, hit]);
      popup.add(card);
      return { card, costText, cost };
    });

    this.refreshPopup = () => {
      for (const { card, costText, cost } of cards) {
        const affordable = this.sim.coins >= cost;
        card.setAlpha(affordable ? 1 : 0.5);
        costText.setColor(affordable ? UI.textAccent : css(SIGNAL.danger));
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
        this.floating.show(slot.x, slot.y - 40, 'Nicht genug Coins', css(SIGNAL.danger), TYPE.body);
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
    this.tutorialSignal('towerPanel');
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

    const bg = addPanel(this, 0, 0, width, height);
    // Swallow taps on the panel background so they don't close it.
    const blocker = this.add.zone(0, 0, width, height).setInteractive();
    const maxLevel = tower.type.levels.length;
    const title = this.add
      .text(-width / 2 + 20, -height / 2 + 16, `${tower.type.name} · Stufe ${tower.level + 1}/${maxLevel}`, {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('h3'),
        color: UI.textAccent,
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
      .text(-width / 2 + 20, -height / 2 + 54, parts.join(' · '), { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text })
      .setOrigin(0, 0);
    popup.add([bg, blocker, title, info]);

    const buttonW = 136;
    const buttonY = height / 2 - 58;
    const nextCost = upgradeCost(tower);
    const upgrade = new Button(this, {
      x: -buttonW - 12,
      y: buttonY,
      width: buttonW,
      height: BUTTON.L,
      fontSize: TYPE.body,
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
          height: BUTTON.L,
          fontSize: TYPE.body,
          label: 'Sammel-\npunkt',
          onPress: () => this.startRally(slot),
        })
      : new Button(this, {
          x: 0,
          y: buttonY,
          width: buttonW,
          height: BUTTON.L,
          fontSize: TYPE.body,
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
      height: BUTTON.L,
      fontSize: TYPE.body,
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
    this.range.lineStyle(3, SIGNAL.highlight, 0.7).strokeCircle(slot.x, slot.y, SLOT_RADIUS + 6);
  }

  private previewRange(slot: BuildSlot, radius: number): void {
    this.markSlot(slot);
    this.range.fillStyle(SIGNAL.highlight, 0.08).fillCircle(slot.x, slot.y, radius);
    this.range.lineStyle(2, SIGNAL.highlight, 0.5).strokeCircle(slot.x, slot.y, radius);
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
      this.floating.show(point.x, point.y - 20, message, css(SIGNAL.danger), TYPE.body);
      return;
    }
    sfx.play('click');
    this.particles.ring(result.point.x, result.point.y, ENGAGE_RADIUS, SIGNAL.team);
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
    if (this.aiming) this.cancelAim();
    this.paused = true;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = addBlocker(this);
    const panel = addPanel(this, cx, cy, 540, 380, { alpha: 1, strokeWidth: 4 });
    const title = this.add.text(cx, cy - 130, 'Pausiert', { fontFamily: UI.fontTitle, fontSize: fontPx('h1'), color: UI.textAccent }).setOrigin(0.5);
    const soundLabel = () => `Ton: ${sfx.enabled || music.enabled ? 'An' : 'Aus'}`;
    const sound: Button = new Button(this, {
      x: cx + 125,
      y: cy - 20,
      width: 220,
      height: BUTTON.L,
      label: soundLabel(),
      onPress: () => {
        const on = !(sfx.enabled || music.enabled);
        sfx.enabled = on;
        music.enabled = on;
        sound.setLabel(soundLabel());
      },
    });
    const buttons = [
      new Button(this, { x: cx - 125, y: cy - 20, width: 220, height: BUTTON.L, label: 'Weiter', onPress: () => this.closePauseMenu() }),
      sound,
      new Button(this, { x: cx - 125, y: cy + 90, width: 220, height: BUTTON.L, label: 'Neustart', onPress: () => this.restart() }),
      new Button(this, { x: cx + 125, y: cy + 90, width: 220, height: BUTTON.L, label: 'Karte', onPress: () => this.scene.start('Levels') }),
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
    const sprites = this.towerSprites.begin();
    for (const tower of this.sim.towers) {
      const sprite = findSprite(this, this.sim.level.era, 'tower', tower.type.id);
      if (sprite) sprites.draw(sprite, tower.x, tower.y);
      else drawTower(g, tower.type.id, tower.x, tower.y);
      drawLevelPips(g, tower.x, tower.y + 36, tower.level, tower.type.levels.length);
      if (!tower.rally) continue;
      const flag = findIcon(this, 'rally');
      if (flag) sprites.draw(flag, tower.rally.x + 22, tower.rally.y + 6, { alpha: 0.9 });
      else drawRallyFlag(g, tower.rally.x + 22, tower.rally.y, tower.type.troop!.color, 0.85);
    }
    sprites.end();
  }

  /** Whether a unit faces left, from how it moved since the last frame. */
  private facesLeft(key: number, x: number, seen: Set<number>): boolean {
    seen.add(key);
    const last = this.lastX.get(key);
    if (!last) {
      this.lastX.set(key, { x, left: false });
      return false;
    }
    if (Math.abs(x - last.x) > 0.01) last.left = x < last.x;
    last.x = x;
    return last.left;
  }

  private drawUnits(): void {
    const g = this.units.clear();
    let boss: Enemy | undefined;
    const now = this.time.now / 1000;
    const era = this.sim.level.era;
    const sprites = this.unitSprites.begin();
    const seen = this.seenUnits;
    seen.clear();
    for (const enemy of this.sim.enemies) {
      const sprite = findSprite(this, era, 'enemy', enemy.type.id, enemy.stunLeft > 0 ? 'idle' : 'walk');
      const left = this.facesLeft(enemy.id * 2, enemy.x, seen);
      if (sprite) {
        sprites.draw(sprite, enemy.x, enemy.y + enemy.type.radius, { originY: 1, flipX: left, time: now, offset: enemy.id });
        // ponytail: sprites stand about 2.5 radii tall; read the frame bounds if one sticks out.
        drawEnemyHealth(g, enemy, enemy.y - enemy.type.radius * 1.5);
      } else drawEnemy(g, enemy);
      if (enemy.type.boss) boss = enemy;
      drawEnemyStatus(g, enemy, now);
    }
    for (const soldier of this.sim.soldiers) {
      if (soldier.respawnLeft > 0) continue;
      const tower = this.sim.towers.find((t) => t.id === soldier.towerId);
      if (!tower) continue;
      const key = soldier.id * 2 + 1;
      const moving = Math.abs((this.lastX.get(key)?.x ?? soldier.x) - soldier.x) > 0.01;
      const left = this.facesLeft(key, soldier.x, seen);
      const sprite = findSprite(this, era, 'soldier', tower.type.id, soldier.targetId !== undefined ? 'fight' : moving ? 'walk' : 'idle');
      if (sprite) {
        sprites.draw(sprite, soldier.x, soldier.y + 10, { originY: 1, flipX: left, time: now, offset: soldier.id });
        drawSoldierHealth(g, soldier.x, soldier.y, soldier.hp / soldier.maxHp);
      } else {
        drawSoldier(g, tower.type.id, soldier.x, soldier.y, tower.type.troop!.color, soldier.hp / soldier.maxHp);
      }
    }
    sprites.end();
    for (const key of this.lastX.keys()) if (!seen.has(key)) this.lastX.delete(key);
    for (const p of this.sim.projectiles) drawProjectile(g, TOWERS[p.towerType].projectile, p);
    if (boss) {
      // Boss health bar below the HUD.
      const w = 420;
      const y = this.view.top + HUD_HEIGHT + 22;
      const ratio = Math.max(0, boss.hp / boss.type.hp);
      g.fillStyle(SIGNAL.shadow, 0.7).fillRect(GAME_WIDTH / 2 - w / 2 - 3, y - 3, w + 6, 18);
      g.fillStyle(SIGNAL.bossBar).fillRect(GAME_WIDTH / 2 - w / 2, y, w * ratio, 12);
    }
  }

  // --- Events --------------------------------------------------------------

  private handleEvent(event: GameEvent): void {
    switch (event.type) {
      case 'towerBuilt':
        this.tutorialSignal('towerBuilt');
        addStat('towersBuilt');
        haptics.play('build');
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y + 10, ART.dust, 12, 140, 4);
        sfx.play('build');
        break;
      case 'towerUpgraded':
        this.tutorialSignal('towerUpgraded');
        haptics.play('build');
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y, SIGNAL.coin, 16, 160, 3, 0.6);
        sfx.play('upgrade');
        break;
      case 'rallyMoved':
        this.drawTowers();
        break;
      case 'soldierSpawned':
        this.particles.burst(event.soldier.x, event.soldier.y, SIGNAL.team, 6, 80, 2.5);
        break;
      case 'soldierDied':
        this.particles.burst(event.soldier.x, event.soldier.y, ART.soldierDown, 10, 120, 3);
        sfx.play('baseHit');
        break;
      case 'abilityUsed':
        this.tutorialSignal('abilityUsed');
        addStat('abilitiesUsed');
        haptics.play('ability');
        this.abilityEffect(event.ability, event.x, event.y);
        break;
      case 'towerSold':
        this.drawTowers();
        this.particles.burst(event.tower.x, event.tower.y, ART.dust, 14, 140, 4);
        this.floating.show(event.tower.x, event.tower.y - 30, `+${event.refund}`, UI.textAccent, TYPE.h3);
        sfx.play('sell');
        break;
      case 'towerFired':
        sfx.play(event.tower.type.sound);
        break;
      case 'impact': {
        for (const color of IMPACT_COLORS[event.damageType]) {
          this.particles.burst(event.x, event.y, color, event.splash ? 6 : 2, event.splash ? 180 : 90);
        }
        if (event.splash) this.particles.ring(event.x, event.y, event.splash, ART.flame);
        break;
      }
      case 'enemyHit': {
        const { enemy, damage, multiplier } = event;
        // Grey = resisted, orange = weak spot, white = normal.
        const color = css(multiplier < 1 ? SIGNAL.resisted : multiplier > 1 ? SIGNAL.weak : SIGNAL.neutral);
        const x = enemy.x + (Math.random() - 0.5) * 16;
        if (!this.reducedEffects) this.floating.show(x, enemy.y - enemy.type.radius - 8, String(Math.round(damage)), color, multiplier > 1 ? TYPE.body : TYPE.small, 28, 600);
        sfx.play('hit');
        break;
      }
      case 'enemyKilled':
        addStat('enemiesDefeated');
        if (event.enemy.type.boss) addStat('bossesDefeated');
        this.particles.burst(event.enemy.x, event.enemy.y, event.enemy.type.color, event.enemy.type.boss ? 40 : 10, 150, 3.5, 0.5);
        this.floating.show(event.enemy.x, event.enemy.y - 30, `+${event.reward}`, UI.textAccent, TYPE.h3, 44, 900);
        sfx.play('kill');
        break;
      case 'baseHit':
        if (!this.reducedEffects) this.cameras.main.shake(120, 0.004);
        haptics.play('baseHit');
        this.tweens.add({ targets: this.baseView, scale: 1.08, duration: 80, yoyo: true });
        this.particles.burst(this.baseView.x, this.baseView.y - 20, SIGNAL.hp, 12, 160, 4);
        this.bastion?.hit();
        this.bastion?.setHealth(this.sim.baseHp / this.sim.maxBaseHp);
        sfx.play('baseHit');
        break;
      case 'waveStarted': {
        this.tutorialSignal('waveStarted');
        const boss = this.sim.waveAt(event.wave)!.groups.map((g) => ENEMIES[g.enemy]).find((e) => e.boss);
        this.banner(boss ? `Welle ${event.wave} · Achtung, ${boss.name}!` : `Welle ${event.wave}`);
        sfx.play('wave');
        break;
      }
      case 'waveCleared':
        this.tutorialSignal('waveCleared');
        addStat('wavesCleared');
        this.banner(`Welle ${event.wave} überstanden · +${event.bonus}`);
        break;
      case 'won':
        this.tutorialSignal('won');
        if (!this.isTutorial) clearRun();
        addStat('levelsWon');
        flushStats();
        haptics.play('won');
        sfx.play('won');
        this.showResult(true);
        break;
      case 'lost':
        if (!this.isTutorial) clearRun();
        if (!this.endlessEra) addStat('levelsLost');
        flushStats();
        haptics.play('lost');
        sfx.play('lost');
        this.showResult(false);
        break;
    }
  }

  private banner(text: string): void {
    const t = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 120, text, {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('h1'),
        color: UI.textAccent,
        stroke: css(SIGNAL.shadow),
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
    if (!this.isTutorial) clearRun();
    this.scene.restart({ levelIndex: this.levelIndex, tutorial: this.isTutorial, endless: this.endlessEra });
  }

  // --- Tutorial ----------------------------------------------------------

  private tutorialSignal(signal: TutorialSignal): void {
    if (this.tutorial?.signal(signal, this.sim)) this.showTutorialStep();
  }

  private showTutorialStep(): void {
    const step = this.tutorial?.step;
    if (!step) return;
    // Not via showHint's caller chain: hideHint would call back here.
    this.showHint(step.text);
  }

  /** A pulsing ring around whatever the current step is about. */
  private drawTutorialMarker(): void {
    const g = this.tutorialMarker;
    if (!g) return;
    g.clear();
    const target = this.tutorial?.step?.target;
    if (!target || this.sim.isOver || this.pauseMenu) return;
    const pulse = 0.5 + 0.5 * Math.sin(this.time.now / 180);
    g.lineStyle(4, SIGNAL.highlight, 0.45 + 0.5 * pulse);
    const grow = 4 + pulse * 6;
    switch (target.kind) {
      case 'slot': {
        const slot = this.sim.level.slots.find((s) => s.id === target.slotId);
        if (slot) g.strokeCircle(slot.x, slot.y, SLOT_RADIUS + 8 + grow);
        break;
      }
      case 'firstTower': {
        const tower = this.sim.towers[0];
        if (tower) g.strokeCircle(tower.x, tower.y, SLOT_RADIUS + 8 + grow);
        break;
      }
      case 'waveButton':
        g.strokeRect(this.waveButton.x - 100 - grow, this.waveButton.y - BUTTON.S / 2 - grow, 200 + 2 * grow, BUTTON.S + 2 * grow);
        break;
      case 'speedButton':
        g.strokeRect(this.speedButton.x - 42 - grow, this.speedButton.y - BUTTON.S / 2 - grow, 84 + 2 * grow, BUTTON.S + 2 * grow);
        break;
      case 'ability': {
        const view = this.abilityViews[0];
        if (view) g.strokeCircle(view.container.x, view.container.y, view.radius + 4 + grow);
        break;
      }
      case 'none':
        break;
    }
  }

  /**
   * Saves the run whenever it is calm (between waves) and something that
   * matters changed. Ability cooldowns alone do not trigger a write.
   */
  private persistRun(): void {
    if (this.isTutorial) return;
    const run = this.sim.snapshot();
    if (!run) return;
    const key = JSON.stringify({ ...run, abilityCooldowns: undefined });
    if (key === this.savedRun) return;
    this.savedRun = key;
    saveRun(run);
    flushStats();
  }

  /** The end of the tutorial: no campaign reward, straight on to the first level. */
  private showTutorialResult(won: boolean): void {
    if (won) markTutorialDone();
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = addBlocker(this);
    const panel = addPanel(this, cx, cy, 700, 380, { alpha: 1, strokeWidth: 4 });
    const title = this.add
      .text(cx, cy - 120, won ? 'Geschafft!' : 'Die Bastion ist gefallen', {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('h1'),
        color: won ? UI.textAccent : css(SIGNAL.danger),
      })
      .setOrigin(0.5);
    const text = this.add
      .text(
        cx,
        cy - 20,
        won
          ? 'Du kennst jetzt die Grundlagen.\nMit Coins aus den Leveln baust du später deine Bastion aus.'
          : 'Kein Problem, das war nur die Übung.\nVersuche es mit einem Turm mehr.',
        { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text, align: 'center' },
      )
      .setOrigin(0.5);
    const button = (x: number, label: string, onPress: () => void) =>
      new Button(this, { x, y: cy + 110, width: 280, height: BUTTON.L, label, onPress });
    const buttons = won
      ? [button(cx - 150, 'Menü', () => this.scene.start('Menu')), button(cx + 150, 'Erstes Level ▶', () => this.scene.start('Game', { levelIndex: 0 }))]
      : [button(cx - 150, 'Menü', () => this.scene.start('Menu')), button(cx + 150, 'Nochmal', () => this.restart())];
    this.add.container(0, 0, [blocker, panel, title, text, ...buttons]).setDepth(DEPTH.overlay);
  }

  private showResult(won: boolean): void {
    this.closePopup();
    this.hideHint();
    if (this.isTutorial) {
      this.showTutorialResult(won);
      return;
    }
    if (this.endlessEra) {
      this.showEndlessResult(this.endlessEra);
      return;
    }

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
    const panel = addPanel(this, cx, cy, 700, 420, { alpha: 1, strokeWidth: 4 });
    const title = this.add
      .text(cx, cy - 150, won ? 'Sieg!' : 'Die Bastion ist gefallen', {
        fontFamily: UI.fontTitle,
        fontSize: won ? fontPx('h1') : fontPx('h1'),
        color: won ? UI.textAccent : css(SIGNAL.danger),
      })
      .setOrigin(0.5);
    const stars = this.add
      .text(cx, cy - 78, won ? starsText(result.stars) : '', { fontFamily: FONT_SANS, fontSize: fontPx('h1'), color: UI.textAccent })
      .setOrigin(0.5);
    const text = this.add
      .text(cx, cy + 6, this.resultText(won, result), { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text, align: 'center' })
      .setOrigin(0.5);

    const hasNext = won && this.levelIndex + 1 < LEVELS.length;
    const buttonY = cy + 136;
    const button = (x: number, label: string, onPress: () => void) => new Button(this, { x, y: buttonY, width: 200, height: BUTTON.L, label, onPress });
    const buttons = [
      button(cx - 215, 'Nochmal', () => this.restart()),
      button(cx, 'Bastion', () => this.scene.start('Base')),
      hasNext
        ? button(cx + 215, 'Weiter ▶', () => this.scene.start('Game', { levelIndex: this.levelIndex + 1 }))
        : button(cx + 215, 'Karte', () => this.scene.start('Levels')),
    ];
    this.add.container(0, 0, [blocker, panel, title, stars, text, ...buttons]).setDepth(DEPTH.overlay);
  }

  /** The end of an endless run: waves survived, the record and coins for new ground. */
  private showEndlessResult(era: EraId): void {
    const cleared = Math.max(0, this.sim.wave - 1);
    const reward = endlessReward(this.endlessBest, cleared);
    const record = cleared > this.endlessBest;
    if (record) saveEndlessRecord(era, cleared);
    if (reward > 0) {
      const save = loadGame();
      save.coins += reward;
      saveGame(save);
    }
    const lines = [record ? `Neuer Rekord! (bisher ${this.endlessBest})` : `Rekord: ${this.endlessBest} Wellen`];
    if (reward > 0) lines.push(`+${reward} Coins für die Bastion`);
    else lines.push('Coins gibt es für jede Welle über deinem Rekord.');

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const blocker = addBlocker(this);
    const panel = addPanel(this, cx, cy, 700, 420, { alpha: 1, strokeWidth: 4 });
    const title = this.add
      .text(cx, cy - 150, 'Die Bastion ist gefallen', { fontFamily: UI.fontTitle, fontSize: fontPx('h1'), color: css(SIGNAL.danger) })
      .setOrigin(0.5);
    const waves = this.add
      .text(cx, cy - 72, `${cleared} ${cleared === 1 ? 'Welle' : 'Wellen'} überstanden`, {
        fontFamily: UI.fontTitle,
        fontSize: fontPx('h2'),
        color: record ? UI.textAccent : UI.text,
      })
      .setOrigin(0.5);
    const text = this.add
      .text(cx, cy + 14, lines.join('\n'), { fontFamily: FONT_SANS, fontSize: fontPx('body'), color: UI.text, align: 'center' })
      .setOrigin(0.5);
    const button = (x: number, label: string, onPress: () => void) => new Button(this, { x, y: cy + 136, width: 200, height: BUTTON.L, label, onPress });
    const buttons = [
      button(cx - 215, 'Nochmal', () => this.restart()),
      button(cx, 'Bastion', () => this.scene.start('Base')),
      button(cx + 215, 'Karte', () => this.scene.start('Levels', { era })),
    ];
    this.add.container(0, 0, [blocker, panel, title, waves, text, ...buttons]).setDepth(DEPTH.overlay);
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
