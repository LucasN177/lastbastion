import type { AbilityDefinition, AbilityId } from '../core/types';

/** Active abilities, one per era, aimed by tapping the map. */
export const ABILITIES: Record<AbilityId, AbilityDefinition> = {
  rockfall: {
    id: 'rockfall',
    name: 'Steinhagel',
    description: 'Felsbrocken treffen alle Gegner im Gebiet und lassen sie kurz taumeln.',
    era: 'stone',
    cooldown: 35,
    radius: 90,
    damage: 60,
    damageType: 'blunt',
    stun: 0.6,
  },
  fireArrows: {
    id: 'fireArrows',
    name: 'Brandpfeile',
    description: 'Ein Pfeilregen setzt alle Gegner im Gebiet in Brand.',
    era: 'bronze',
    cooldown: 40,
    radius: 110,
    damage: 40,
    damageType: 'fire',
    burn: { dps: 30, duration: 5 },
  },
  portcullis: {
    id: 'portcullis',
    name: 'Fallgitter',
    description: 'Ein Gitter kracht auf den Weg und hält alle Gegner im Gebiet fest.',
    era: 'medieval',
    cooldown: 50,
    radius: 80,
    damage: 100,
    damageType: 'blunt',
    stun: 2.5,
  },
  powderKeg: {
    id: 'powderKeg',
    name: 'Pulverfass',
    description: 'Ein Fass Schwarzpulver explodiert und setzt das Gebiet in Brand.',
    era: 'gunpowder',
    cooldown: 45,
    radius: 105,
    damage: 280,
    damageType: 'fire',
    burn: { dps: 70, duration: 4 },
  },
  shrapnel: {
    id: 'shrapnel',
    name: 'Schrapnell',
    description: 'Eine Granate platzt über dem Weg und überschüttet alle Gegner mit Splittern.',
    era: 'industrial',
    cooldown: 45,
    radius: 125,
    damage: 900,
    damageType: 'pierce',
    stun: 0.8,
  },
};

export const ABILITY_ORDER: readonly AbilityId[] = ['rockfall', 'fireArrows', 'portcullis', 'powderKeg', 'shrapnel'];
