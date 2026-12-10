/**
 * The ages the bastion advances through. Each era unlocks new towers, enemies,
 * building levels and a map theme. Advancing happens in the bastion once every
 * level of the current era is won.
 */
export interface EraTheme {
  grass: number;
  grassDark: number;
  path: number;
  pathEdge: number;
}

export interface EraDefinition {
  id: EraId;
  name: string;
  /** Campaign coins required to advance from the previous era into this one. */
  advanceCost: number;
  /** Primary UI colour. */
  color: number;
  theme: EraTheme;
}

export type EraId = 'stone' | 'bronze' | 'medieval' | 'gunpowder' | 'industrial' | 'modern' | 'future';

const GREEN: EraTheme = { grass: 0x4a6b3a, grassDark: 0x3d5a30, path: 0xb08d57, pathEdge: 0x8a6c3f };

export const ERAS: readonly EraDefinition[] = [
  { id: 'stone', name: 'Steinzeit', advanceCost: 0, color: 0x8b7355, theme: GREEN },
  {
    id: 'bronze',
    name: 'Bronzezeit',
    advanceCost: 400,
    color: 0xcd7f32,
    theme: { grass: 0x7d7a45, grassDark: 0x686536, path: 0xc9a66b, pathEdge: 0x9c7c48 },
  },
  {
    id: 'medieval',
    name: 'Mittelalter',
    advanceCost: 900,
    color: 0x7a7a8c,
    theme: { grass: 0x41693a, grassDark: 0x34582e, path: 0x8f8a80, pathEdge: 0x66625a },
  },
  {
    id: 'gunpowder',
    name: 'Schwarzpulver',
    advanceCost: 2000,
    color: 0x5a4632,
    theme: { grass: 0x56713f, grassDark: 0x475f34, path: 0x9a8a6a, pathEdge: 0x6f6248 },
  },
  {
    id: 'industrial',
    name: 'Industrialisierung',
    advanceCost: 4000,
    color: 0x6e6e6e,
    theme: { grass: 0x5d6650, grassDark: 0x4c5442, path: 0x6f6862, pathEdge: 0x4a4541 },
  },
  {
    id: 'modern',
    name: 'Moderne',
    advanceCost: 5500,
    color: 0x3c5a3c,
    // Dry scrubland and asphalt.
    theme: { grass: 0x6a6b48, grassDark: 0x585a3b, path: 0x55585a, pathEdge: 0x3a3c3e },
  },
  {
    id: 'future',
    name: 'Zukunft',
    advanceCost: 7000,
    color: 0x2ad4ff,
    // Blue-grey alloy plates and a pale, glowing roadway.
    theme: { grass: 0x3a4a54, grassDark: 0x2f3d46, path: 0x8fa3b2, pathEdge: 0x55697a },
  },
];

export function getEra(id: EraId): EraDefinition {
  const era = ERAS.find((e) => e.id === id);
  if (!era) throw new Error(`Unknown era: ${id}`);
  return era;
}

/** Position of an era in the timeline; compare with this to check "at least era X". */
export function eraIndex(id: EraId): number {
  return ERAS.findIndex((e) => e.id === id);
}

export function isEraId(value: unknown): value is EraId {
  return ERAS.some((e) => e.id === value);
}

/** Returns the era following `id`, or undefined if it is the last one. */
export function nextEra(id: EraId): EraDefinition | undefined {
  const index = eraIndex(id);
  return index >= 0 ? ERAS[index + 1] : undefined;
}
