import type { ResearchDefinition } from '../core/types';

/**
 * The research tree: five nodes per era in two rows. Roots are open as soon
 * as the era is reached, the second row needs its parent.
 */
export const RESEARCH: readonly ResearchDefinition[] = [
  // --- Stone age ---
  {
    id: 'heavyStones',
    era: 'stone',
    name: 'Schwere Steine',
    description: '+15 % Wucht-Schaden',
    cost: 120,
    requires: [],
    row: 0,
    column: 0,
    apply: (m) => void (m.typeDamage.blunt += 0.15),
  },
  {
    id: 'flintTips',
    era: 'stone',
    name: 'Feuersteinspitzen',
    description: '+15 % Stich-Schaden',
    cost: 120,
    requires: [],
    row: 0,
    column: 1,
    apply: (m) => void (m.typeDamage.pierce += 0.15),
  },
  {
    id: 'pitch',
    era: 'stone',
    name: 'Harz',
    description: '+15 % Feuer-Schaden',
    cost: 120,
    requires: [],
    row: 0,
    column: 2,
    apply: (m) => void (m.typeDamage.fire += 0.15),
  },
  {
    id: 'lookouts',
    era: 'stone',
    name: 'Ausguck',
    description: '+8 % Reichweite aller Türme',
    cost: 220,
    requires: ['flintTips'],
    row: 1,
    column: 1,
    apply: (m) => void (m.range += 0.08),
  },
  {
    id: 'rockfallMastery',
    era: 'stone',
    name: 'Lose Felsen',
    description: 'Fähigkeiten: +25 % Wirkung, 15 % schneller bereit',
    cost: 220,
    requires: ['heavyStones'],
    row: 1,
    column: 0,
    apply: (m) => {
      m.abilityPower += 0.25;
      m.abilityCooldown -= 0.15;
    },
  },

  // --- Bronze age ---
  {
    id: 'counterweights',
    era: 'bronze',
    name: 'Gegengewichte',
    description: '+15 % Wucht-Schaden',
    cost: 260,
    requires: [],
    row: 0,
    column: 0,
    apply: (m) => void (m.typeDamage.blunt += 0.15),
  },
  {
    id: 'bronzeTips',
    era: 'bronze',
    name: 'Bronzespitzen',
    description: '+15 % Stich-Schaden',
    cost: 260,
    requires: [],
    row: 0,
    column: 1,
    apply: (m) => void (m.typeDamage.pierce += 0.15),
  },
  {
    id: 'oiledArrows',
    era: 'bronze',
    name: 'Ölgetränkte Pfeile',
    description: '+15 % Feuer-Schaden',
    cost: 260,
    requires: [],
    row: 0,
    column: 2,
    apply: (m) => void (m.typeDamage.fire += 0.15),
  },
  {
    id: 'drill',
    era: 'bronze',
    name: 'Drill',
    description: 'Soldaten: +20 % Leben und Schaden',
    cost: 420,
    requires: ['bronzeTips'],
    row: 1,
    column: 1,
    apply: (m) => {
      m.troopHp += 0.2;
      m.troopDamage += 0.2;
    },
  },
  {
    id: 'fireArrowsMastery',
    era: 'bronze',
    name: 'Pechfässer',
    description: 'Fähigkeiten: +25 % Wirkung, 15 % schneller bereit',
    cost: 420,
    requires: ['oiledArrows'],
    row: 1,
    column: 2,
    apply: (m) => {
      m.abilityPower += 0.25;
      m.abilityCooldown -= 0.15;
    },
  },

  // --- Middle ages ---
  {
    id: 'ironShot',
    era: 'medieval',
    name: 'Eisenkugeln',
    description: '+20 % Wucht-Schaden',
    cost: 500,
    requires: [],
    row: 0,
    column: 0,
    apply: (m) => void (m.typeDamage.blunt += 0.2),
  },
  {
    id: 'temperedSteel',
    era: 'medieval',
    name: 'Gehärteter Stahl',
    description: '+20 % Stich-Schaden',
    cost: 500,
    requires: [],
    row: 0,
    column: 1,
    apply: (m) => void (m.typeDamage.pierce += 0.2),
  },
  {
    id: 'watchtowers',
    era: 'medieval',
    name: 'Wachtürme',
    description: '+8 % Reichweite aller Türme',
    cost: 500,
    requires: [],
    row: 0,
    column: 2,
    apply: (m) => void (m.range += 0.08),
  },
  {
    id: 'chivalry',
    era: 'medieval',
    name: 'Ritterorden',
    description: 'Soldaten: +25 % Leben und Schaden',
    cost: 750,
    requires: ['temperedSteel'],
    row: 1,
    column: 1,
    apply: (m) => {
      m.troopHp += 0.25;
      m.troopDamage += 0.25;
    },
  },
  {
    id: 'portcullisMastery',
    era: 'medieval',
    name: 'Torwächter',
    description: 'Fähigkeiten: +25 % Wirkung, 15 % schneller bereit',
    cost: 750,
    requires: ['watchtowers'],
    row: 1,
    column: 2,
    apply: (m) => {
      m.abilityPower += 0.25;
      m.abilityCooldown -= 0.15;
    },
  },
];
