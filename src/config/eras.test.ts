import { describe, expect, it } from 'vitest';
import { eraIndex, ERAS, getEra, isEraId, nextEra } from './eras';

describe('eras', () => {
  it('starts in the stone age at no cost', () => {
    expect(ERAS[0]?.id).toBe('stone');
    expect(ERAS[0]?.advanceCost).toBe(0);
  });

  it('has strictly increasing costs', () => {
    for (let i = 1; i < ERAS.length; i++) {
      expect(ERAS[i]!.advanceCost).toBeGreaterThan(ERAS[i - 1]!.advanceCost);
    }
  });

  it('resolves eras, their order and successors', () => {
    expect(getEra('medieval').name).toBe('Mittelalter');
    expect(eraIndex('bronze')).toBeGreaterThan(eraIndex('stone'));
    expect(nextEra('stone')?.id).toBe('bronze');
    expect(nextEra('future')).toBeUndefined();
    expect(isEraId('bronze')).toBe(true);
    expect(isEraId('steam')).toBe(false);
  });
});
