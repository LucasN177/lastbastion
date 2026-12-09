import type { EnemyType, EnemyTypeId } from '../core/types';

export const ENEMIES: Record<EnemyTypeId, EnemyType> = {
  tribesman: { id: 'tribesman', name: 'Stammeskrieger', hp: 55, speed: 60, reward: 5, baseDamage: 1, radius: 14, color: 0xb5651d },
  wolf: { id: 'wolf', name: 'Wolf', hp: 30, speed: 110, reward: 4, baseDamage: 1, radius: 12, color: 0x9e9e9e },
  brute: { id: 'brute', name: 'Keulenträger', hp: 260, speed: 38, reward: 15, baseDamage: 3, radius: 20, color: 0x6d4c41 },
};
