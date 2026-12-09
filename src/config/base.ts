import type { BuildingDefinition, BuildingId } from '../core/types';

/**
 * Buildings of the bastion, upgraded between levels with campaign coins.
 * Every era adds two more levels and renames the building.
 */
export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  palisade: {
    id: 'palisade',
    names: { stone: 'Palisade', bronze: 'Lehmmauer', medieval: 'Steinmauer' },
    describe: (value) => `+${value} Leben der Basis`,
    levels: [
      { cost: 80, value: 5, era: 'stone' },
      { cost: 180, value: 10, era: 'stone' },
      { cost: 320, value: 15, era: 'stone' },
      { cost: 450, value: 22, era: 'bronze' },
      { cost: 600, value: 30, era: 'bronze' },
      { cost: 800, value: 40, era: 'medieval' },
      { cost: 1000, value: 50, era: 'medieval' },
    ],
  },
  smithy: {
    id: 'smithy',
    names: { stone: 'Werkstatt', bronze: 'Bronzegießerei', medieval: 'Schmiede' },
    describe: (value) => `+${Math.round(value * 100)} % Turmschaden`,
    levels: [
      { cost: 120, value: 0.1, era: 'stone' },
      { cost: 260, value: 0.2, era: 'stone' },
      { cost: 450, value: 0.3, era: 'stone' },
      { cost: 600, value: 0.4, era: 'bronze' },
      { cost: 800, value: 0.5, era: 'bronze' },
      { cost: 1050, value: 0.65, era: 'medieval' },
      { cost: 1300, value: 0.8, era: 'medieval' },
    ],
  },
  market: {
    id: 'market',
    names: { stone: 'Tauschplatz', bronze: 'Markt', medieval: 'Handelshaus' },
    describe: (value) => `+${value} Start-Coins`,
    levels: [
      { cost: 100, value: 30, era: 'stone' },
      { cost: 220, value: 60, era: 'stone' },
      { cost: 380, value: 100, era: 'stone' },
      { cost: 500, value: 140, era: 'bronze' },
      { cost: 650, value: 180, era: 'bronze' },
      { cost: 850, value: 230, era: 'medieval' },
      { cost: 1050, value: 300, era: 'medieval' },
    ],
  },
  /** The first level unlocks troops in every level; later levels toughen them. */
  barracks: {
    id: 'barracks',
    names: { stone: 'Kriegerhütte', bronze: 'Kaserne', medieval: 'Garnison' },
    describe: (value) => (value === 0 ? 'Truppen freigeschaltet' : `Truppen +${Math.round(value * 100)} % Leben`),
    levels: [
      { cost: 100, value: 0, era: 'stone' },
      { cost: 200, value: 0.15, era: 'stone' },
      { cost: 350, value: 0.3, era: 'stone' },
      { cost: 500, value: 0.45, era: 'bronze' },
      { cost: 650, value: 0.6, era: 'bronze' },
      { cost: 850, value: 0.8, era: 'medieval' },
      { cost: 1050, value: 1, era: 'medieval' },
    ],
  },
};

export const BUILDING_ORDER: readonly BuildingId[] = ['palisade', 'smithy', 'market', 'barracks'];
