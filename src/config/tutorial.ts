import type { TutorialStep } from '../core/tutorial';
import type { LevelDefinition } from '../core/types';

/** A short, forgiving level that walks through the basics step by step. */
export const TUTORIAL_LEVEL: LevelDefinition = {
  id: 'tutorial',
  name: 'Übungsplatz',
  reward: 0,
  startCoins: 150,
  baseHp: 20,
  era: 'stone',
  path: [
    { x: -40, y: 260 },
    { x: 520, y: 260 },
    { x: 520, y: 500 },
    { x: 1180, y: 500 },
  ],
  slots: [
    // Right at the bend: the first tower covers both legs of the path.
    { id: 't1', x: 435, y: 345 },
    { id: 't2', x: 660, y: 390 },
    { id: 't3', x: 260, y: 150 },
    { id: 't4', x: 900, y: 620 },
  ],
  waves: [
    { groups: [{ enemy: 'tribesman', count: 3, interval: 3 }] },
    { groups: [{ enemy: 'tribesman', count: 5, interval: 2.4 }, { enemy: 'wolf', count: 2, interval: 2, delay: 8 }] },
    { groups: [{ enemy: 'tribesman', count: 6, interval: 2 }, { enemy: 'shieldbearer', count: 2, interval: 3, delay: 6 }] },
  ],
};

/** The ability the tutorial teaches; available there even before research. */
export const TUTORIAL_ABILITY = 'rockfall' as const;

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    text: 'Willkommen! Tippe auf den leuchtenden Bauplatz.',
    until: 'buildMenu',
    target: { kind: 'slot', slotId: 't1' },
    alreadyDone: (g) => g.towers.length > 0,
  },
  {
    text: 'Wähle die Steinschleuder: Sie wirft Steine auf Gegner in ihrer Reichweite.',
    until: 'towerBuilt',
    target: { kind: 'slot', slotId: 't1' },
    alreadyDone: (g) => g.towers.length > 0,
  },
  {
    text: 'Gut! Starte jetzt oben rechts die erste Welle.',
    until: 'waveStarted',
    target: { kind: 'waveButton' },
    alreadyDone: (g) => g.wave >= 1,
  },
  {
    text: 'Türme schießen von selbst. Jeder Gegner, der die Bastion erreicht, kostet Leben.',
    until: 'waveCleared',
    target: { kind: 'none' },
    alreadyDone: (g) => g.wave >= 2,
  },
  {
    text: 'Besiegte Gegner bringen Coins. Tippe auf deinen Turm.',
    until: 'towerPanel',
    target: { kind: 'firstTower' },
    alreadyDone: (g) => g.towers.some((t) => t.level > 0),
  },
  {
    text: 'Tippe auf „Verbessern“: mehr Schaden und Reichweite.',
    until: 'towerUpgraded',
    target: { kind: 'firstTower' },
    alreadyDone: (g) => g.towers.some((t) => t.level > 0),
  },
  {
    text: 'Baue gern noch einen Turm und starte dann Welle 2.',
    until: 'waveStarted',
    target: { kind: 'waveButton' },
    alreadyDone: (g) => g.wave >= 2,
  },
  {
    text: 'Wird es eng, hilft der Steinhagel. Tippe oben auf sein Symbol …',
    until: 'abilityAiming',
    target: { kind: 'ability' },
    alreadyDone: (g) => (g.abilityCooldowns.rockfall ?? 0) > 0,
  },
  {
    text: '… und dann auf die Gegner auf dem Weg.',
    until: 'abilityUsed',
    target: { kind: 'none' },
    alreadyDone: (g) => (g.abilityCooldowns.rockfall ?? 0) > 0,
  },
  {
    text: 'Mit „1×“ schaltest du auf doppelte Geschwindigkeit.',
    until: 'speedChanged',
    target: { kind: 'speedButton' },
  },
  {
    text: 'Halte die letzte Welle auf, dann ist die Bastion sicher!',
    until: 'won',
    target: { kind: 'none' },
  },
];
