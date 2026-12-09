import type { EnemyType, EnemyTypeId } from '../core/types';

export const ENEMIES: Record<EnemyTypeId, EnemyType> = {
  tribesman: { id: 'tribesman', name: 'Stammeskrieger', hp: 55, speed: 60, reward: 5, baseDamage: 1, radius: 14, color: 0xb5651d },
  /** Fast. */
  wolf: { id: 'wolf', name: 'Wolf', hp: 30, speed: 110, reward: 4, baseDamage: 1, radius: 12, color: 0x9e9e9e },
  /** Tough and slow; thick hide softens blunt hits. */
  brute: {
    id: 'brute',
    name: 'Keulenträger',
    hp: 260,
    speed: 38,
    reward: 15,
    baseDamage: 3,
    resist: { blunt: 0.75 },
    radius: 20,
    color: 0x6d4c41,
  },
  /** Armoured: the hide shield stops spears, but stones still crush it. */
  shieldbearer: {
    id: 'shieldbearer',
    name: 'Schildträger',
    hp: 90,
    speed: 50,
    reward: 8,
    baseDamage: 1,
    resist: { pierce: 0.4, blunt: 1.25 },
    radius: 16,
    color: 0x8d8d6a,
  },
  /** Swarm: many weak enemies, ideal for area damage. */
  rats: {
    id: 'rats',
    name: 'Ratten',
    hp: 12,
    speed: 85,
    reward: 1,
    baseDamage: 1,
    resist: { fire: 1.5 },
    radius: 8,
    color: 0x5a4e44,
  },
  /** Boss. */
  mammoth: {
    id: 'mammoth',
    name: 'Mammut',
    hp: 1800,
    speed: 26,
    reward: 100,
    baseDamage: 10,
    resist: { pierce: 0.8, fire: 0.75 },
    radius: 32,
    color: 0x7a4a2a,
    boss: true,
  },

  // --- Bronze age ----------------------------------------------------------
  /** Bronze armour turns spear and arrow points. */
  warrior: {
    id: 'warrior',
    name: 'Bronzekrieger',
    hp: 160,
    speed: 55,
    reward: 9,
    baseDamage: 1,
    resist: { pierce: 0.8 },
    radius: 15,
    color: 0xcd7f32,
  },
  /** Fast and sturdy. */
  chariot: {
    id: 'chariot',
    name: 'Streitwagen',
    hp: 240,
    speed: 105,
    reward: 16,
    baseDamage: 2,
    resist: { blunt: 0.8 },
    radius: 19,
    color: 0x8d6236,
  },
  /** Boss. */
  elephant: {
    id: 'elephant',
    name: 'Kriegselefant',
    hp: 5000,
    speed: 24,
    reward: 250,
    baseDamage: 12,
    resist: { pierce: 0.7 },
    radius: 34,
    color: 0x8a8a8a,
    boss: true,
  },

  // --- Middle ages ---------------------------------------------------------
  footman: {
    id: 'footman',
    name: 'Fußsoldat',
    hp: 260,
    speed: 58,
    reward: 10,
    baseDamage: 1,
    resist: { pierce: 0.9 },
    radius: 15,
    color: 0x8c8c9c,
  },
  /** Very fast cavalry. */
  horseman: {
    id: 'horseman',
    name: 'Reiter',
    hp: 380,
    speed: 115,
    reward: 18,
    baseDamage: 2,
    radius: 18,
    color: 0x5d4037,
  },
  /** Plate armour: only heavy bolts and crushing blows really hurt. */
  knight: {
    id: 'knight',
    name: 'Ritter',
    hp: 700,
    speed: 48,
    reward: 28,
    baseDamage: 3,
    resist: { pierce: 0.5, fire: 0.8 },
    radius: 19,
    color: 0xb0b6c0,
  },
  /** Slow siege engine with a roof against arrows; wood burns well. */
  ram: {
    id: 'ram',
    name: 'Rammbock',
    hp: 1400,
    speed: 30,
    reward: 45,
    baseDamage: 8,
    resist: { pierce: 0.4, fire: 1.4 },
    radius: 24,
    color: 0x6d4c41,
  },
  /** Boss. */
  siegeTower: {
    id: 'siegeTower',
    name: 'Belagerungsturm',
    hp: 14000,
    speed: 20,
    reward: 500,
    baseDamage: 20,
    resist: { pierce: 0.5, fire: 1.3 },
    radius: 38,
    color: 0x795548,
    boss: true,
  },
};
