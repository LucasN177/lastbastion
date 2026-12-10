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

  // --- Age of gunpowder ----------------------------------------------------
  /** Line infantry in coats: no armour left worth mentioning. */
  musketeer: {
    id: 'musketeer',
    name: 'Musketier',
    hp: 720,
    speed: 56,
    reward: 14,
    baseDamage: 1,
    resist: { pierce: 0.9 },
    radius: 15,
    color: 0x2f4a7a,
  },
  /** Breastplate and helmet; the long pikes keep blows at bay. */
  pikeman: {
    id: 'pikeman',
    name: 'Pikenier',
    hp: 1150,
    speed: 46,
    reward: 20,
    baseDamage: 2,
    resist: { pierce: 0.6, blunt: 1.15 },
    radius: 16,
    color: 0x8d6e4b,
  },
  /** Armoured heavy cavalry: fast and hard to stop. */
  cuirassier: {
    id: 'cuirassier',
    name: 'Kürassier',
    hp: 1250,
    speed: 112,
    reward: 30,
    baseDamage: 2,
    resist: { pierce: 0.75 },
    radius: 19,
    color: 0x37474f,
  },
  /** Boss: a giant siege gun dragged to the walls. */
  bombard: {
    id: 'bombard',
    name: 'Bombarde',
    hp: 32000,
    speed: 18,
    reward: 900,
    baseDamage: 20,
    resist: { pierce: 0.75, fire: 0.8 },
    radius: 38,
    color: 0x4e4e4e,
    boss: true,
  },

  // --- Industrialisation ---------------------------------------------------
  infantry: {
    id: 'infantry',
    name: 'Infanterist',
    hp: 2200,
    speed: 60,
    reward: 20,
    baseDamage: 1,
    resist: { fire: 0.9 },
    radius: 15,
    color: 0x6b6a45,
  },
  /** Mounted riflemen: very fast. */
  dragoon: {
    id: 'dragoon',
    name: 'Dragoner',
    hp: 2900,
    speed: 122,
    reward: 36,
    baseDamage: 2,
    radius: 19,
    color: 0x3e2f24,
  },
  /** Riveted steel on tracks: bullets bounce off, shells crack it. */
  steamTank: {
    id: 'steamTank',
    name: 'Dampfpanzer',
    hp: 7200,
    speed: 32,
    reward: 85,
    baseDamage: 8,
    resist: { pierce: 0.6, fire: 0.7, blunt: 1.2 },
    radius: 25,
    color: 0x5d6168,
  },
  /** Boss: an airship full of hydrogen, so fire hurts it badly. */
  zeppelin: {
    id: 'zeppelin',
    name: 'Luftschiff',
    hp: 125000,
    speed: 17,
    reward: 1500,
    baseDamage: 25,
    resist: { blunt: 0.75, fire: 1.4 },
    radius: 42,
    color: 0xb0aca0,
    boss: true,
  },

  // --- Modern age ----------------------------------------------------------
  /** Helmet and body armour: bullets lose some of their bite. */
  assault: {
    id: 'assault',
    name: 'Sturmsoldat',
    hp: 5200,
    speed: 64,
    reward: 24,
    baseDamage: 1,
    resist: { pierce: 0.85 },
    radius: 15,
    color: 0x5a6640,
  },
  /** An armed off-road car: very fast, thin skin. */
  jeep: {
    id: 'jeep',
    name: 'Geländewagen',
    hp: 6600,
    speed: 132,
    reward: 40,
    baseDamage: 2,
    resist: { fire: 1.15 },
    radius: 19,
    color: 0x7a7550,
  },
  /** Composite armour shrugs off bullets; warheads and fire still get through. */
  battleTank: {
    id: 'battleTank',
    name: 'Kampfpanzer',
    hp: 18500,
    speed: 34,
    reward: 100,
    baseDamage: 8,
    resist: { pierce: 0.6, blunt: 0.85, fire: 1.15 },
    radius: 26,
    color: 0x5b6346,
  },
  /** Boss: an armoured attack helicopter. */
  gunship: {
    id: 'gunship',
    name: 'Kampfhubschrauber',
    hp: 280000,
    speed: 20,
    reward: 1800,
    baseDamage: 25,
    resist: { blunt: 0.75, fire: 1.2 },
    radius: 40,
    color: 0x3f4a36,
    boss: true,
  },

  // --- Future -------------------------------------------------------------
  /** A combat robot: armour plating deflects bullets and blades. */
  android: {
    id: 'android',
    name: 'Kampfroboter',
    hp: 12500,
    speed: 66,
    reward: 30,
    baseDamage: 1,
    resist: { pierce: 0.8 },
    radius: 15,
    color: 0x8a96a3,
  },
  /** A light, very fast drone; heat fries its electronics. */
  drone: {
    id: 'drone',
    name: 'Kampfdrohne',
    hp: 14500,
    speed: 140,
    reward: 46,
    baseDamage: 2,
    resist: { fire: 1.2, blunt: 0.9 },
    radius: 18,
    color: 0x4a5866,
  },
  /** A hovering tank behind a heat shield; only a hard kinetic hit cracks it. */
  hoverTank: {
    id: 'hoverTank',
    name: 'Schwebepanzer',
    hp: 42000,
    speed: 36,
    reward: 120,
    baseDamage: 8,
    resist: { fire: 0.75, pierce: 0.75, blunt: 1.2 },
    radius: 26,
    color: 0x5a6672,
  },
  /** Boss: the mothership, slow and enormous. */
  mothership: {
    id: 'mothership',
    name: 'Mutterschiff',
    hp: 600000,
    speed: 17,
    reward: 2400,
    baseDamage: 30,
    resist: { pierce: 0.75, blunt: 1.1 },
    radius: 44,
    color: 0x3a4450,
    boss: true,
  },
};
