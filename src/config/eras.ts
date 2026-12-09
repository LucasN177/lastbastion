/**
 * The ages the bastion advances through. Each era unlocks a new tier of
 * towers, units and base upgrades. Balancing values are placeholders until
 * the economy milestone (see docs/IMPLEMENTATION_PLAN.md).
 */
export interface EraDefinition {
  id: EraId;
  name: string;
  /** Coins required to advance from the previous era into this one. */
  advanceCost: number;
  /** First level in which this era can be reached. */
  unlockLevel: number;
  /** Primary UI/theme colour. */
  color: number;
}

export type EraId = 'stone' | 'bronze' | 'medieval' | 'gunpowder' | 'industrial' | 'modern' | 'future';

export const ERAS: readonly EraDefinition[] = [
  { id: 'stone', name: 'Steinzeit', advanceCost: 0, unlockLevel: 1, color: 0x8b7355 },
  { id: 'bronze', name: 'Bronzezeit', advanceCost: 500, unlockLevel: 4, color: 0xcd7f32 },
  { id: 'medieval', name: 'Mittelalter', advanceCost: 1500, unlockLevel: 8, color: 0x7a7a8c },
  { id: 'gunpowder', name: 'Schwarzpulver', advanceCost: 4000, unlockLevel: 12, color: 0x5a4632 },
  { id: 'industrial', name: 'Industrialisierung', advanceCost: 9000, unlockLevel: 16, color: 0x6e6e6e },
  { id: 'modern', name: 'Moderne', advanceCost: 20000, unlockLevel: 20, color: 0x3c5a3c },
  { id: 'future', name: 'Zukunft', advanceCost: 45000, unlockLevel: 25, color: 0x2ad4ff },
];

export function getEra(id: EraId): EraDefinition {
  const era = ERAS.find((e) => e.id === id);
  if (!era) throw new Error(`Unknown era: ${id}`);
  return era;
}

/** Returns the era following `id`, or undefined if it is the last one. */
export function nextEra(id: EraId): EraDefinition | undefined {
  const index = ERAS.findIndex((e) => e.id === id);
  return index >= 0 ? ERAS[index + 1] : undefined;
}
