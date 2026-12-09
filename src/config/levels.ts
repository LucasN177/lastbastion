import type { LevelDefinition } from '../core/types';

/** Level 1 – the stone-age valley. Coordinates are in the 1280×720 game space. */
export const LEVEL_1: LevelDefinition = {
  id: 'stone-1',
  name: 'Das Tal',
  startCoins: 120,
  baseHp: 20,
  path: [
    { x: -40, y: 200 },
    { x: 300, y: 200 },
    { x: 300, y: 520 },
    { x: 640, y: 520 },
    { x: 640, y: 260 },
    { x: 980, y: 260 },
    { x: 980, y: 560 },
    { x: 1180, y: 560 },
  ],
  slots: [
    { id: 's1', x: 190, y: 310 },
    { id: 's2', x: 410, y: 130 },
    { id: 's3', x: 410, y: 400 },
    { id: 's4', x: 530, y: 410 },
    { id: 's5', x: 520, y: 640 },
    { id: 's6', x: 760, y: 380 },
    { id: 's7', x: 810, y: 150 },
    { id: 's8', x: 870, y: 460 },
    { id: 's9', x: 1090, y: 400 },
    { id: 's10', x: 1100, y: 160 },
  ],
  waves: [
    { groups: [{ enemy: 'tribesman', count: 6, interval: 1.4 }] },
    { groups: [{ enemy: 'tribesman', count: 8, interval: 1.1 }, { enemy: 'wolf', count: 4, interval: 0.9, delay: 6 }] },
    { groups: [{ enemy: 'wolf', count: 12, interval: 0.6 }] },
    // Armour: shields shrug off spears, stones crush them.
    { groups: [{ enemy: 'shieldbearer', count: 8, interval: 1.3 }, { enemy: 'tribesman', count: 6, interval: 0.9, delay: 2 }] },
    // Swarm: many weak rats, area damage shines.
    { groups: [{ enemy: 'rats', count: 30, interval: 0.2 }, { enemy: 'tribesman', count: 8, interval: 0.8, delay: 3 }] },
    { groups: [{ enemy: 'tribesman', count: 18, interval: 0.6 }, { enemy: 'brute', count: 3, interval: 3, delay: 3 }] },
    {
      groups: [
        { enemy: 'wolf', count: 18, interval: 0.4 },
        { enemy: 'shieldbearer', count: 10, interval: 0.9, delay: 2 },
        { enemy: 'rats', count: 40, interval: 0.15, delay: 8 },
        { enemy: 'brute', count: 4, interval: 2.5, delay: 5 },
      ],
    },
    // Boss wave.
    {
      groups: [
        { enemy: 'tribesman', count: 20, interval: 0.7 },
        { enemy: 'shieldbearer', count: 10, interval: 1, delay: 4 },
        { enemy: 'mammoth', count: 1, interval: 1, delay: 6 },
        { enemy: 'rats', count: 30, interval: 0.2, delay: 10 },
      ],
    },
  ],
};
