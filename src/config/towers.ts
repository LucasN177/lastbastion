import type { DamageType, TargetPriority, TowerType, TowerTypeId } from '../core/types';
import { eraIndex, type EraId } from './eras';

export const TOWERS: Record<TowerTypeId, TowerType> = {
  /** Fast, short range, blunt: good against shields. */
  slingshot: {
    id: 'slingshot',
    name: 'Steinschleuder',
    era: 'stone',
    damageType: 'blunt',
    projectileSpeed: 450,
    projectile: 'stone',
    sound: 'shoot',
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
    era: 'stone',
    damageType: 'pierce',
    projectileSpeed: 650,
    projectile: 'spear',
    sound: 'spear',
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
    era: 'stone',
    damageType: 'fire',
    projectileSpeed: 340,
    projectile: 'fire',
    sound: 'fire',
    color: 0xe25822,
    levels: [
      { cost: 110, damage: 14, range: 140, cooldown: 1.6, splash: 60 },
      { cost: 80, damage: 20, range: 150, cooldown: 1.5, splash: 70 },
      { cost: 120, damage: 28, range: 160, cooldown: 1.4, splash: 80 },
    ],
  },
  /** Bronze age: rapid arrows at long range. */
  archer: {
    id: 'archer',
    name: 'Bogenschützen',
    era: 'bronze',
    damageType: 'pierce',
    projectileSpeed: 800,
    projectile: 'arrow',
    sound: 'shoot',
    color: 0xa0522d,
    levels: [
      { cost: 120, damage: 22, range: 210, cooldown: 0.7 },
      { cost: 90, damage: 30, range: 220, cooldown: 0.6 },
      { cost: 140, damage: 42, range: 235, cooldown: 0.5 },
    ],
  },
  /** Bronze age: hurls rocks over a long distance, crushing groups. */
  catapult: {
    id: 'catapult',
    name: 'Katapult',
    era: 'bronze',
    damageType: 'blunt',
    projectileSpeed: 380,
    projectile: 'boulder',
    sound: 'spear',
    color: 0x8d6236,
    levels: [
      { cost: 170, damage: 45, range: 280, cooldown: 2.4, splash: 55 },
      { cost: 120, damage: 65, range: 290, cooldown: 2.2, splash: 60 },
      { cost: 180, damage: 90, range: 300, cooldown: 2, splash: 70 },
    ],
  },
  /** Middle ages: heavy bolts that punch through armour. */
  crossbow: {
    id: 'crossbow',
    name: 'Armbrustturm',
    era: 'medieval',
    damageType: 'pierce',
    projectileSpeed: 900,
    projectile: 'bolt',
    sound: 'spear',
    color: 0x7a7a8c,
    levels: [
      { cost: 200, damage: 70, range: 250, cooldown: 1.3 },
      { cost: 150, damage: 100, range: 260, cooldown: 1.2 },
      { cost: 220, damage: 145, range: 275, cooldown: 1.1 },
    ],
  },
  /** Middle ages: siege engine with huge range and area damage. */
  trebuchet: {
    id: 'trebuchet',
    name: 'Tribok',
    era: 'medieval',
    damageType: 'blunt',
    projectileSpeed: 360,
    projectile: 'boulder',
    sound: 'spear',
    color: 0x5d4037,
    levels: [
      { cost: 280, damage: 120, range: 360, cooldown: 3.2, splash: 75 },
      { cost: 200, damage: 170, range: 375, cooldown: 3, splash: 80 },
      { cost: 300, damage: 240, range: 390, cooldown: 2.8, splash: 90 },
    ],
  },

  // --- Barracks: soldiers block enemies on the path ---------------------------
  /** Stone age: two club warriors. */
  camp: {
    id: 'camp',
    name: 'Kriegerlager',
    era: 'stone',
    damageType: 'blunt',
    projectileSpeed: 0,
    projectile: 'stone',
    sound: 'build',
    color: 0x8d6236,
    troop: { name: 'Keulenkrieger', color: 0xb5651d },
    levels: [
      { cost: 90, damage: 12, range: 170, cooldown: 1, troops: { count: 2, hp: 120, respawn: 8 } },
      { cost: 70, damage: 18, range: 175, cooldown: 1, troops: { count: 2, hp: 180, respawn: 7 } },
      { cost: 110, damage: 26, range: 180, cooldown: 0.9, troops: { count: 3, hp: 260, respawn: 6 } },
    ],
  },
  /** Bronze age: three spearmen with bronze shields. */
  spearmen: {
    id: 'spearmen',
    name: 'Speerkämpfer',
    era: 'bronze',
    damageType: 'pierce',
    projectileSpeed: 0,
    projectile: 'stone',
    sound: 'build',
    color: 0xcd7f32,
    troop: { name: 'Speerkämpfer', color: 0xcd7f32 },
    levels: [
      { cost: 160, damage: 24, range: 180, cooldown: 0.9, troops: { count: 3, hp: 270, respawn: 7 } },
      { cost: 120, damage: 33, range: 185, cooldown: 0.9, troops: { count: 3, hp: 390, respawn: 6 } },
      { cost: 170, damage: 45, range: 190, cooldown: 0.8, troops: { count: 3, hp: 540, respawn: 5 } },
    ],
  },
  /** Middle ages: three armoured knights. */
  knights: {
    id: 'knights',
    name: 'Ritterhalle',
    era: 'medieval',
    damageType: 'blunt',
    projectileSpeed: 0,
    projectile: 'stone',
    sound: 'build',
    color: 0x7a7a8c,
    troop: { name: 'Ritter', color: 0xc8ccd4 },
    levels: [
      { cost: 260, damage: 51, range: 190, cooldown: 1, troops: { count: 3, hp: 600, respawn: 7 } },
      { cost: 190, damage: 72, range: 195, cooldown: 1, troops: { count: 3, hp: 840, respawn: 6 } },
      { cost: 260, damage: 99, range: 200, cooldown: 0.9, troops: { count: 3, hp: 1140, respawn: 5 } },
    ],
  },
};

export const TOWER_ORDER: readonly TowerTypeId[] = [
  'slingshot',
  'spear',
  'fire',
  'archer',
  'catapult',
  'crossbow',
  'trebuchet',
  'camp',
  'spearmen',
  'knights',
];

/**
 * What the build menu offers once the bastion has reached `era`: every ranged
 * tower so far, oldest first, plus only the newest barracks (when troops are unlocked).
 */
export function towersForEra(era: EraId, troops = false): TowerTypeId[] {
  const reached = TOWER_ORDER.filter((id) => eraIndex(TOWERS[id].era) <= eraIndex(era));
  const ranged = reached.filter((id) => !TOWERS[id].troop);
  const barracks = reached.filter((id) => TOWERS[id].troop).at(-1);
  return troops && barracks ? [...ranged, barracks] : ranged;
}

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
