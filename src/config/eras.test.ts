import { describe, expect, it } from 'vitest';
import { ERAS, getEra, nextEra } from './eras';

describe('eras', () => {
  it('starts in the stone age at no cost', () => {
    expect(ERAS[0]?.id).toBe('stone');
    expect(ERAS[0]?.advanceCost).toBe(0);
  });

  it('has strictly increasing costs and unlock levels', () => {
    for (let i = 1; i < ERAS.length; i++) {
      expect(ERAS[i]!.advanceCost).toBeGreaterThan(ERAS[i - 1]!.advanceCost);
      expect(ERAS[i]!.unlockLevel).toBeGreaterThan(ERAS[i - 1]!.unlockLevel);
    }
  });

  it('resolves eras and their successors', () => {
    expect(getEra('medieval').name).toBe('Mittelalter');
    expect(nextEra('stone')?.id).toBe('bronze');
    expect(nextEra('future')).toBeUndefined();
  });
});
