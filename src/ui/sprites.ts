import Phaser from 'phaser';
import type { EraId } from '../config/eras';
import { atlasesFor, frameAt, resolveSprite, SPRITE_SCALE, type ResolvedSprite, type SpriteCategory, type SpriteState } from './spriteFrames';

/**
 * Sprite atlases, one per era (DESIGN.md 7.5). `public/sprites/index.json`
 * lists the eras that have an atlas; each is `sprites/<era>.webp` with a
 * Phaser JSON-hash `sprites/<era>.json`. Wherever no sprite exists, the code
 * graphics from draw.ts are drawn instead.
 */

const INDEX_KEY = 'sprites-index';
const atlasKey = (era: EraId) => `atlas-${era}`;
const lookups = new Map<string, ResolvedSprite | null>();

/** Queue the sprite index; call in a scene's preload(). */
export function preloadSpriteIndex(scene: Phaser.Scene): void {
  scene.load.json(INDEX_KEY, 'sprites/index.json');
}

/**
 * Loads the atlases needed to show `era` that are not loaded yet. Returns
 * true and calls `onLoaded` when done if anything had to be loaded.
 */
export function ensureEraSprites(scene: Phaser.Scene, era: EraId, onLoaded?: () => void): boolean {
  const index = scene.cache.json.get(INDEX_KEY) as { eras?: EraId[] } | undefined;
  const missing = atlasesFor(index?.eras ?? [], era).filter((e) => !scene.textures.exists(atlasKey(e)));
  if (missing.length === 0) return false;
  for (const e of missing) scene.load.atlas(atlasKey(e), `sprites/${e}.webp`, `sprites/${e}.json`);
  scene.load.once(Phaser.Loader.Events.COMPLETE, () => {
    lookups.clear();
    onLoaded?.();
  });
  scene.load.start();
  return true;
}

/** The sprite for an object in the look of `era`, if an atlas has one. */
export function findSprite(
  scene: Phaser.Scene,
  era: EraId,
  category: SpriteCategory,
  id: string,
  state: SpriteState = 'idle',
): ResolvedSprite | undefined {
  const key = `${era}|${category}|${id}|${state}`;
  let found = lookups.get(key);
  if (found === undefined) {
    const textures = scene.textures;
    found =
      resolveSprite((atlasEra, frame) => textures.exists(atlasKey(atlasEra)) && textures.get(atlasKey(atlasEra)).has(frame), era, category, id, state) ??
      null;
    lookups.set(key, found);
  }
  return found ?? undefined;
}

/** A still image of one frame of a sprite (default the first), for icons, buildings and map pieces. */
export function addSpriteImage(scene: Phaser.Scene, sprite: ResolvedSprite, x: number, y: number, scale = 1, frame = 0): Phaser.GameObjects.Image {
  return scene.add.image(x, y, atlasKey(sprite.era), sprite.frames[frame]).setScale(SPRITE_SCALE * scale);
}

/** A sprite frame repeated over a w × h area (game px) with its top-left at (x, y): the map ground. */
export function addSpriteTiles(scene: Phaser.Scene, sprite: ResolvedSprite, x: number, y: number, w: number, h: number): Phaser.GameObjects.TileSprite {
  return scene.add
    .tileSprite(x, y, w / SPRITE_SCALE, h / SPRITE_SCALE, atlasKey(sprite.era), sprite.frames[0])
    .setOrigin(0)
    .setScale(SPRITE_SCALE);
}

/** A signal icon (coin, heart, star, …): the same in every era, kept in the first era's atlas. */
export function findIcon(scene: Phaser.Scene, id: string): ResolvedSprite | undefined {
  return findSprite(scene, 'stone', 'icon', id);
}

export interface SpriteDrawOptions {
  /** Without a frame pivot: 0.5 centres the sprite on (x, y); 1 puts its bottom edge there (foot point). */
  originY?: number;
  flipX?: boolean;
  /** Seconds, for the animation frame. */
  time?: number;
  /** Desynchronises the animation of units of the same kind. */
  offset?: number;
  alpha?: number;
}

/**
 * Pooled images for sprites redrawn every frame (units, towers). Call
 * begin(), draw() for each object, then end() to hide what was not used.
 */
export class SpriteLayer {
  private readonly pool: Phaser.GameObjects.Image[] = [];
  private used = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
  ) {}

  begin(): this {
    this.used = 0;
    return this;
  }

  draw(sprite: ResolvedSprite, x: number, y: number, options: SpriteDrawOptions = {}): void {
    let image = this.pool[this.used];
    if (!image) {
      image = this.scene.add.image(0, 0, atlasKey(sprite.era), sprite.frames[0]).setDepth(this.depth).setScale(SPRITE_SCALE);
      this.pool.push(image);
    }
    this.used++;
    image.setTexture(atlasKey(sprite.era), frameAt(sprite, options.time ?? 0, options.offset ?? 0));
    // Frames packed with a pivot (art/common/pack_atlas.py) carry their own anchor.
    if (!image.frame.customPivot) image.setOrigin(0.5, options.originY ?? 0.5);
    image
      .setPosition(x, y)
      .setFlipX(options.flipX ?? false)
      .setAlpha(options.alpha ?? 1)
      .setVisible(true);
  }

  end(): void {
    for (let i = this.used; i < this.pool.length; i++) this.pool[i]!.setVisible(false);
  }
}
