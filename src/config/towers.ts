import type { DamageType, TargetPriority, TowerType, TowerTypeId } from '../core/types';

export const TOWERS: Record<TowerTypeId, TowerType> = {
  /** Fast, short range, blunt: good against shields. */
  slingshot: {
    id: 'slingshot',
    name: 'Steinschleuder',
    damageType: 'blunt',
    projectileSpeed: 450,
    color: 0x9c8b6e,
    levels: [
      { cost: 50, damage: 10, range: 150, cooldown: 0.8 },
      { cost: 40, damage: 14, range: 160, cooldown: 0.7 },
      { cost: 70, damage: 20, range: 175, cooldown: 0.6 },
    ],
  },
  /** Slow, long range, high pierce damage: good against single tough targets. */
  spear: {
    id: 'spear',
    name: 'Speerwerfer',
    damageType: 'pierce',
    projectileSpeed: 650,
    color: 0x7b5e3b,
    levels: [
      { cost: 80, damage: 28, range: 230, cooldown: 1.8 },
      { cost: 60, damage: 40, range: 245, cooldown: 1.6 },
      { cost: 100, damage: 58, range: 260, cooldown: 1.4 },
    ],
  },
  /** Lobs burning pots: area fire damage, ideal against swarms. */
  fire: {
    id: 'fire',
    name: 'Feuerkorb',
    damageType: 'fire',
    projectileSpeed: 340,
    color: 0xe25822,
    levels: [
      { cost: 110, damage: 14, range: 140, cooldown: 1.6, splash: 60 },
      { cost: 80, damage: 20, range: 150, cooldown: 1.5, splash: 70 },
      { cost: 120, damage: 28, range: 160, cooldown: 1.4, splash: 80 },
    ],
  },
};

export const TOWER_ORDER: readonly TowerTypeId[] = ['slingshot', 'spear', 'fire'];

export const DAMAGE_TYPE_NAMES: Record<DamageType, string> = {
  pierce: 'Stich',
  blunt: 'Wucht',
  fire: 'Feuer',
};

export const TARGET_NAMES: Record<TargetPriority, string> = {
  first: 'Erster',
  last: 'Letzter',
  strongest: 'Stärkster',
  nearest: 'Nächster',
};
