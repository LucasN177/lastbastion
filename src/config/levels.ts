import type { LevelDefinition } from '../core/types';

/** Level 1 – the stone-age valley. Coordinates are in the 1280×720 game space. */
export const LEVEL_1: LevelDefinition = {
  id: 'stone-1',
  name: 'Das Tal',
  reward: 150,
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

/** Level 2 – a long winding route along the river; more swarms and shields. */
export const LEVEL_2: LevelDefinition = {
  id: 'stone-2',
  name: 'Am Fluss',
  reward: 220,
  startCoins: 130,
  baseHp: 20,
  path: [
    { x: 200, y: -40 },
    { x: 200, y: 300 },
    { x: 520, y: 300 },
    { x: 520, y: 140 },
    { x: 860, y: 140 },
    { x: 860, y: 460 },
    { x: 380, y: 460 },
    { x: 380, y: 620 },
    { x: 1140, y: 620 },
  ],
  slots: [
    { id: 's1', x: 90, y: 200 },
    { id: 's2', x: 310, y: 200 },
    { id: 's3', x: 360, y: 380 },
    { id: 's4', x: 690, y: 230 },
    { id: 's5', x: 690, y: 370 },
    { id: 's6', x: 980, y: 300 },
    { id: 's7', x: 1000, y: 140 },
    { id: 's8', x: 620, y: 540 },
    { id: 's9', x: 250, y: 540 },
    { id: 's10', x: 1000, y: 520 },
  ],
  waves: [
    { groups: [{ enemy: 'tribesman', count: 10, interval: 1 }] },
    { groups: [{ enemy: 'wolf', count: 12, interval: 0.6 }, { enemy: 'tribesman', count: 6, interval: 1, delay: 4 }] },
    { groups: [{ enemy: 'shieldbearer', count: 12, interval: 1 }] },
    { groups: [{ enemy: 'rats', count: 50, interval: 0.12 }, { enemy: 'tribesman', count: 10, interval: 0.8, delay: 3 }] },
    { groups: [{ enemy: 'tribesman', count: 20, interval: 0.6 }, { enemy: 'brute', count: 6, interval: 2.2, delay: 4 }] },
    { groups: [{ enemy: 'wolf', count: 20, interval: 0.35 }, { enemy: 'shieldbearer', count: 14, interval: 0.8, delay: 3 }] },
    { groups: [{ enemy: 'rats', count: 60, interval: 0.1 }, { enemy: 'brute', count: 8, interval: 1.8, delay: 2 }] },
    {
      groups: [
        { enemy: 'tribesman', count: 30, interval: 0.45 },
        { enemy: 'shieldbearer', count: 16, interval: 0.7, delay: 2 },
        { enemy: 'brute', count: 8, interval: 1.8, delay: 6 },
      ],
    },
    {
      groups: [
        { enemy: 'mammoth', count: 1, interval: 1 },
        { enemy: 'wolf', count: 30, interval: 0.4 },
        { enemy: 'rats', count: 40, interval: 0.15, delay: 6 },
        { enemy: 'shieldbearer', count: 12, interval: 0.9, delay: 10 },
        { enemy: 'brute', count: 4, interval: 3, delay: 14 },
      ],
    },
  ],
};

/** Level 3 – the caves: a shorter route and heavier enemies, two mammoths at the end. */
export const LEVEL_3: LevelDefinition = {
  id: 'stone-3',
  name: 'Die Höhlen',
  reward: 300,
  startCoins: 180,
  baseHp: 20,
  path: [
    { x: -40, y: 600 },
    { x: 260, y: 600 },
    { x: 260, y: 180 },
    { x: 640, y: 180 },
    { x: 640, y: 560 },
    { x: 1000, y: 560 },
    { x: 1000, y: 260 },
    { x: 1140, y: 260 },
  ],
  slots: [
    { id: 's1', x: 140, y: 500 },
    { id: 's2', x: 160, y: 300 },
    { id: 's3', x: 370, y: 300 },
    { id: 's4', x: 370, y: 480 },
    { id: 's5', x: 520, y: 300 },
    { id: 's6', x: 520, y: 460 },
    { id: 's7', x: 760, y: 420 },
    { id: 's8', x: 880, y: 420 },
    { id: 's9', x: 820, y: 250 },
    { id: 's10', x: 820, y: 660 },
    { id: 's11', x: 1120, y: 420 },
  ],
  waves: [
    { groups: [{ enemy: 'tribesman', count: 10, interval: 1.1 }] },
    { groups: [{ enemy: 'wolf', count: 12, interval: 0.6 }] },
    { groups: [{ enemy: 'shieldbearer', count: 8, interval: 1.1 }, { enemy: 'tribesman', count: 6, interval: 0.9, delay: 3 }] },
    { groups: [{ enemy: 'rats', count: 50, interval: 0.12 }] },
    { groups: [{ enemy: 'brute', count: 6, interval: 2 }, { enemy: 'tribesman', count: 20, interval: 0.6, delay: 2 }] },
    { groups: [{ enemy: 'shieldbearer', count: 20, interval: 0.7 }, { enemy: 'wolf', count: 20, interval: 0.4, delay: 4 }] },
    { groups: [{ enemy: 'mammoth', count: 1, interval: 1 }, { enemy: 'rats', count: 30, interval: 0.12, delay: 4 }] },
    { groups: [{ enemy: 'brute', count: 10, interval: 1.6 }, { enemy: 'shieldbearer', count: 20, interval: 0.7, delay: 3 }] },
    {
      groups: [
        { enemy: 'wolf', count: 36, interval: 0.28 },
        { enemy: 'tribesman', count: 36, interval: 0.45, delay: 3 },
        { enemy: 'brute', count: 6, interval: 2, delay: 6 },
        { enemy: 'rats', count: 60, interval: 0.1, delay: 8 },
      ],
    },
    {
      groups: [
        { enemy: 'mammoth', count: 3, interval: 6 },
        { enemy: 'shieldbearer', count: 20, interval: 0.8, delay: 2 },
        { enemy: 'brute', count: 10, interval: 1.8, delay: 6 },
        { enemy: 'rats', count: 40, interval: 0.12, delay: 12 },
      ],
    },
  ],
};

/** The stone-age campaign in play order. */
export const LEVELS: readonly LevelDefinition[] = [LEVEL_1, LEVEL_2, LEVEL_3];
