import type { BuildingDefinition, BuildingId } from '../core/types';

/**
 * Buildings of the bastion, upgraded between levels with campaign coins.
 * Every era adds two more levels and renames the building.
 */
export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  palisade: {
    id: 'palisade',
    names: { stone: 'Palisade', bronze: 'Lehmmauer', medieval: 'Steinmauer', gunpowder: 'Sternschanze', industrial: 'Festungsring', modern: 'Betonbunker', future: 'Schildwall' },
    describe: (value) => `+${value} Leben der Basis`,
    levels: [
      { cost: 80, value: 5, era: 'stone' },
      { cost: 180, value: 10, era: 'stone' },
      { cost: 320, value: 15, era: 'stone' },
      { cost: 450, value: 22, era: 'bronze' },
      { cost: 600, value: 30, era: 'bronze' },
      { cost: 800, value: 40, era: 'medieval' },
      { cost: 1000, value: 50, era: 'medieval' },
      { cost: 1400, value: 62, era: 'gunpowder' },
      { cost: 1750, value: 75, era: 'gunpowder' },
      { cost: 2300, value: 90, era: 'industrial' },
      { cost: 2800, value: 110, era: 'industrial' },
      { cost: 3600, value: 130, era: 'modern' },
      { cost: 4400, value: 155, era: 'modern' },
      { cost: 5400, value: 180, era: 'future' },
      { cost: 6400, value: 210, era: 'future' },
    ],
  },
  smithy: {
    id: 'smithy',
    names: { stone: 'Werkstatt', bronze: 'Bronzegießerei', medieval: 'Schmiede', gunpowder: 'Stückgießerei', industrial: 'Stahlwerk', modern: 'Rüstungswerk', future: 'Nanofabrik' },
    describe: (value) => `+${Math.round(value * 100)} % Turmschaden`,
    levels: [
      { cost: 120, value: 0.1, era: 'stone' },
      { cost: 260, value: 0.2, era: 'stone' },
      { cost: 450, value: 0.3, era: 'stone' },
      { cost: 600, value: 0.4, era: 'bronze' },
      { cost: 800, value: 0.5, era: 'bronze' },
      { cost: 1050, value: 0.65, era: 'medieval' },
      { cost: 1300, value: 0.8, era: 'medieval' },
      { cost: 1700, value: 0.95, era: 'gunpowder' },
      { cost: 2100, value: 1.1, era: 'gunpowder' },
      { cost: 2800, value: 1.3, era: 'industrial' },
      { cost: 3400, value: 1.5, era: 'industrial' },
      { cost: 4300, value: 1.75, era: 'modern' },
      { cost: 5200, value: 2, era: 'modern' },
      { cost: 6300, value: 2.3, era: 'future' },
      { cost: 7500, value: 2.6, era: 'future' },
    ],
  },
  market: {
    id: 'market',
    names: { stone: 'Tauschplatz', bronze: 'Markt', medieval: 'Handelshaus', gunpowder: 'Kontor', industrial: 'Börse', modern: 'Handelszentrum', future: 'Handelsnetz' },
    describe: (value) => `+${value} Start-Coins`,
    levels: [
      { cost: 100, value: 30, era: 'stone' },
      { cost: 220, value: 60, era: 'stone' },
      { cost: 380, value: 100, era: 'stone' },
      { cost: 500, value: 140, era: 'bronze' },
      { cost: 650, value: 180, era: 'bronze' },
      { cost: 850, value: 230, era: 'medieval' },
      { cost: 1050, value: 300, era: 'medieval' },
      { cost: 1400, value: 380, era: 'gunpowder' },
      { cost: 1750, value: 460, era: 'gunpowder' },
      { cost: 2300, value: 560, era: 'industrial' },
      { cost: 2800, value: 680, era: 'industrial' },
      { cost: 3600, value: 820, era: 'modern' },
      { cost: 4400, value: 980, era: 'modern' },
      { cost: 5400, value: 1180, era: 'future' },
      { cost: 6400, value: 1400, era: 'future' },
    ],
  },
  /** The first level unlocks troops in every level; later levels toughen them. */
  barracks: {
    id: 'barracks',
    names: { stone: 'Kriegerhütte', bronze: 'Kaserne', medieval: 'Garnison', gunpowder: 'Zeughaus', industrial: 'Exerzierplatz', modern: 'Militärbasis', future: 'Kommandozentrale' },
    describe: (value) => (value === 0 ? 'Truppen freigeschaltet' : `Truppen +${Math.round(value * 100)} % Leben`),
    levels: [
      { cost: 100, value: 0, era: 'stone' },
      { cost: 200, value: 0.15, era: 'stone' },
      { cost: 350, value: 0.3, era: 'stone' },
      { cost: 500, value: 0.45, era: 'bronze' },
      { cost: 650, value: 0.6, era: 'bronze' },
      { cost: 850, value: 0.8, era: 'medieval' },
      { cost: 1050, value: 1, era: 'medieval' },
      { cost: 1400, value: 1.2, era: 'gunpowder' },
      { cost: 1750, value: 1.4, era: 'gunpowder' },
      { cost: 2300, value: 1.65, era: 'industrial' },
      { cost: 2800, value: 1.9, era: 'industrial' },
      { cost: 3600, value: 2.2, era: 'modern' },
      { cost: 4400, value: 2.5, era: 'modern' },
      { cost: 5400, value: 2.85, era: 'future' },
      { cost: 6400, value: 3.2, era: 'future' },
    ],
  },
};

export const BUILDING_ORDER: readonly BuildingId[] = ['palisade', 'smithy', 'market', 'barracks'];
