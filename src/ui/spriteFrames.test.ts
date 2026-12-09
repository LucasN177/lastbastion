import { describe, expect, it } from 'vitest';
import type { EraId } from '../config/eras';
import { atlasesFor, frameAt, frameName, resolveSprite } from './spriteFrames';

function atlases(frames: Partial<Record<EraId, string[]>>) {
  return (era: EraId, frame: string) => frames[era]?.includes(frame) ?? false;
}

describe('sprite frames', () => {
  it('names frames as era/category/id_state_frame', () => {
    expect(frameName('bronze', 'enemy', 'chariot', 'walk', 2)).toBe('bronze/enemy/chariot_walk_2');
  });

  it('collects consecutive frames', () => {
    const has = atlases({ stone: ['stone/enemy/wolf_walk_0', 'stone/enemy/wolf_walk_1', 'stone/enemy/wolf_walk_3'] });
    expect(resolveSprite(has, 'stone', 'enemy', 'wolf', 'walk')).toEqual({
      era: 'stone',
      frames: ['stone/enemy/wolf_walk_0', 'stone/enemy/wolf_walk_1'],
    });
  });

  it('prefers the current era and falls back to earlier ones', () => {
    const has = atlases({
      stone: ['stone/tower/slingshot_idle_0'],
      medieval: ['medieval/tower/slingshot_idle_0'],
    });
    expect(resolveSprite(has, 'bronze', 'tower', 'slingshot')?.era).toBe('stone');
    expect(resolveSprite(has, 'future', 'tower', 'slingshot')?.era).toBe('medieval');
  });

  it('falls back to idle when a state is missing, and to nothing without frames', () => {
    const has = atlases({ stone: ['stone/soldier/camp_idle_0'] });
    expect(resolveSprite(has, 'stone', 'soldier', 'camp', 'fight')?.frames).toEqual(['stone/soldier/camp_idle_0']);
    expect(resolveSprite(has, 'stone', 'soldier', 'spearmen', 'fight')).toBeUndefined();
  });

  it('animates at a fixed rate', () => {
    const sprite = { era: 'stone' as const, frames: ['a', 'b', 'c'] };
    expect(frameAt(sprite, 0)).toBe('a');
    expect(frameAt(sprite, 0.1)).toBe('b');
    expect(frameAt(sprite, 1)).toBe('c'); // 11 frames per second, 11 mod 3 = 2
  });

  it('loads the atlases of all eras up to the shown one', () => {
    expect(atlasesFor(['stone', 'medieval', 'bronze'], 'bronze')).toEqual(['stone', 'bronze']);
  });
});
