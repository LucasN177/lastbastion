import { ERAS, eraIndex, type EraId } from '../config/eras';

/**
 * Sprite naming and lookup, see DESIGN.md 7.5. Kept free of Phaser so it can
 * be tested in node; src/ui/sprites.ts connects it to loaded textures.
 */

export type SpriteCategory = 'tower' | 'enemy' | 'soldier' | 'ability' | 'base' | 'building' | 'map' | 'icon';
export type SpriteState = 'idle' | 'walk' | 'attack' | 'fight' | 'die';

/** Animation speed of all sprites, frames per second. */
export const SPRITE_FPS = 11;
/** Sprites are drawn at twice the game-pixel size. */
export const SPRITE_SCALE = 0.5;

/** `era/category/id_state_frame`, e.g. `bronze/enemy/chariot_walk_2`. */
export function frameName(era: EraId, category: SpriteCategory, id: string, state: SpriteState, frame: number): string {
  return `${era}/${category}/${id}_${state}_${frame}`;
}

export interface ResolvedSprite {
  /** Era whose atlas holds the frames. */
  era: EraId;
  frames: string[];
}

/**
 * Finds the frames of a sprite for the look of `era`. Searches the atlas of
 * that era first, then earlier eras, so a later era can re-skin earlier
 * content. A missing state falls back to `idle`. `has` says whether a loaded
 * atlas contains a frame; undefined means no sprite, draw the code graphic.
 */
export function resolveSprite(
  has: (era: EraId, frame: string) => boolean,
  era: EraId,
  category: SpriteCategory,
  id: string,
  state: SpriteState = 'idle',
): ResolvedSprite | undefined {
  const states: SpriteState[] = state === 'idle' ? ['idle'] : [state, 'idle'];
  for (const wanted of states) {
    for (let i = eraIndex(era); i >= 0; i--) {
      const atlasEra = ERAS[i]!.id;
      const frames: string[] = [];
      while (has(atlasEra, frameName(atlasEra, category, id, wanted, frames.length))) {
        frames.push(frameName(atlasEra, category, id, wanted, frames.length));
      }
      if (frames.length > 0) return { era: atlasEra, frames };
    }
  }
  return undefined;
}

/** The frame to show at `seconds`; `offset` desynchronises units of the same kind. */
export function frameAt(sprite: ResolvedSprite, seconds: number, offset = 0): string {
  const index = Math.floor(seconds * SPRITE_FPS + offset) % sprite.frames.length;
  return sprite.frames[index]!;
}

/** Eras whose atlases are needed to show `era`: all listed eras up to it. */
export function atlasesFor(available: readonly EraId[], era: EraId): EraId[] {
  return available.filter((e) => eraIndex(e) >= 0 && eraIndex(e) <= eraIndex(era));
}
