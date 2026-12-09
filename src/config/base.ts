import type { BuildingDefinition, BuildingId } from '../core/types';

/** Buildings of the bastion, upgraded between levels with campaign coins. */
export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  palisade: {
    id: 'palisade',
    name: 'Palisade',
    describe: (value) => `+${value} Leben der Basis`,
    levels: [
      { cost: 80, value: 5 },
      { cost: 180, value: 10 },
      { cost: 320, value: 15 },
    ],
  },
  smithy: {
    id: 'smithy',
    name: 'Werkstatt',
    describe: (value) => `+${Math.round(value * 100)} % Turmschaden`,
    levels: [
      { cost: 120, value: 0.1 },
      { cost: 260, value: 0.2 },
      { cost: 450, value: 0.3 },
    ],
  },
  market: {
    id: 'market',
    name: 'Tauschplatz',
    describe: (value) => `+${value} Start-Coins`,
    levels: [
      { cost: 100, value: 30 },
      { cost: 220, value: 60 },
      { cost: 380, value: 100 },
    ],
  },
};

export const BUILDING_ORDER: readonly BuildingId[] = ['palisade', 'smithy', 'market'];
