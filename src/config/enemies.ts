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
};
