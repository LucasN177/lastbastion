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
};

export const ABILITY_ORDER: readonly AbilityId[] = ['rockfall', 'fireArrows', 'portcullis'];
