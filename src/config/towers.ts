import type { TowerType, TowerTypeId } from '../core/types';

export const TOWERS: Record<TowerTypeId, TowerType> = {
  slingshot: {
    id: 'slingshot',
    name: 'Steinschleuder',
    cost: 50,
    damage: 10,
    range: 150,
    cooldown: 0.8,
    projectileSpeed: 450,
    color: 0x9c8b6e,
  },
  spear: {
    id: 'spear',
    name: 'Speerwerfer',
    cost: 80,
    damage: 28,
    range: 230,
    cooldown: 1.8,
    projectileSpeed: 650,
    color: 0x7b5e3b,
  },
};

export const TOWER_ORDER: readonly TowerTypeId[] = ['slingshot', 'spear'];
