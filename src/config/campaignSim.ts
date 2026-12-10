import {
  advanceEra,
  buildingUpgradeCost,
  buyResearch,
  checkEraAdvance,
  isLevelUnlocked,
  isLevelWon,
  modifiersFor,
  newSave,
  recordResult,
  researchState,
  troopsUnlocked,
  upgradeBuilding,
  type SaveData,
} from '../core/campaign';
import type { TowerTypeId } from '../core/types';
import { ABILITIES } from './abilities';
import { playGreedy } from './autoplay';
import { BUILDING_ORDER, BUILDINGS } from './base';
import { getEra, type EraId } from './eras';
import { LEVELS } from './levels';
import { RESEARCH } from './research';

/**
 * A headless player for the whole campaign: plays levels with the greedy
 * autoplayer, spends campaign coins on the bastion and research and advances
 * through the eras. Used by balancing tests and `npm run balance`.
 */

const MIX: Record<string, readonly TowerTypeId[]> = {
  stone: ['slingshot', 'spear', 'fire', 'slingshot', 'spear'],
  bronze: ['archer', 'catapult', 'archer', 'fire', 'catapult'],
  medieval: ['crossbow', 'trebuchet', 'crossbow', 'archer', 'catapult'],
  gunpowder: ['musket', 'cannon', 'musket', 'crossbow', 'trebuchet'],
  industrial: ['gatling', 'howitzer', 'gatling', 'musket', 'cannon'],
  modern: ['sniper', 'rocket', 'sniper', 'gatling', 'howitzer'],
  future: ['laser', 'railgun', 'laser', 'sniper', 'rocket'],
};
const BARRACKS: Record<string, TowerTypeId> = { stone: 'camp', bronze: 'spearmen', medieval: 'knights', gunpowder: 'landsknechte', industrial: 'riflemen', modern: 'commandos', future: 'mechs' };

export interface Attempt {
  level: string;
  era: EraId;
  won: boolean;
  stars: number;
  reward: number;
  /** Campaign coins after the reward, before shopping. */
  coins: number;
  /** Everything bought after this attempt. */
  bought: string[];
}

export interface CampaignRun {
  attempts: Attempt[];
  finished: boolean;
  save: SaveData;
}

/** Buys the cheapest available upgrade or research until the coins run out. Keeps `reserve` untouched. */
function shop(save: SaveData, reserve: number, research: boolean): string[] {
  const bought: string[] = [];
  for (;;) {
    const offers: { cost: number; name: string; buy: () => void }[] = [];
    for (const id of BUILDING_ORDER) {
      const cost = buildingUpgradeCost(save, BUILDINGS[id]);
      if (cost !== undefined) offers.push({ cost, name: id, buy: () => upgradeBuilding(save, BUILDINGS[id]) });
    }
    // A player who ignores research spends everything on the bastion.
    for (const node of research ? RESEARCH : []) {
      if (researchState(save, node) === 'available') offers.push({ cost: node.cost, name: node.id, buy: () => buyResearch(save, node) });
    }
    const cheapest = offers.sort((a, b) => a.cost - b.cost)[0];
    if (!cheapest || save.coins - cheapest.cost < reserve) return bought;
    cheapest.buy();
    bought.push(cheapest.name);
  }
}

/** The next level to play: the first unwon one, otherwise the weakest result of the current era. */
function pickLevel(save: SaveData): number {
  const open = LEVELS.findIndex((level, i) => !isLevelWon(save, level) && isLevelUnlocked(save, LEVELS, i));
  if (open >= 0) return open;
  let best = -1;
  for (const [i, level] of LEVELS.entries()) {
    if (level.era !== save.era) continue;
    if (best < 0 || save.levels[level.id]!.stars < save.levels[LEVELS[best]!.id]!.stars) best = i;
  }
  return best;
}

export function simulateCampaign(maxAttempts = 120, options = { abilities: true, research: true }): CampaignRun {
  const save = newSave();
  const attempts: Attempt[] = [];
  const abilities = Object.values(ABILITIES);
  while (attempts.length < maxAttempts && !LEVELS.every((l) => isLevelWon(save, l))) {
    const level = LEVELS[pickLevel(save)]!;
    const modifiers = modifiersFor(save, BUILDINGS, options.research ? RESEARCH : [], abilities);
    const era = level.era;
    // After a loss, try the other plan: with or without a barracks.
    const losses = attempts.filter((a) => a.level === level.id && !a.won).length;
    const [first, ...rest] = MIX[era]!;
    const mix = troopsUnlocked(save) && losses % 2 === 0 ? [first!, BARRACKS[era]!, ...rest] : MIX[era]!;
    const game = playGreedy(level, modifiers, mix, true, options.abilities);
    const won = game.status === 'won';
    const recorded = recordResult(save, level, {
      won,
      baseHp: game.baseHp,
      maxBaseHp: game.maxBaseHp,
      wavesCleared: won ? game.totalWaves : Math.max(0, game.wave - 1),
    });
    const attempt: Attempt = { level: level.id, era: save.era, won, stars: recorded.stars, reward: recorded.reward, coins: save.coins, bought: [] };
    attempts.push(attempt);

    if (advanceEra(save, LEVELS).ok) attempt.bought.push(`Zeitalter ${getEra(save.era).name}`);
    const check = checkEraAdvance(save, LEVELS);
    // Once every level of the era is won, save up for the next era first.
    const reserve = !check.ok && check.reason === 'notEnoughCoins' ? check.era.advanceCost : 0;
    attempt.bought.push(...shop(save, reserve, options.research));
  }
  return { attempts, finished: LEVELS.every((l) => isLevelWon(save, l)), save };
}

export function formatCampaign(run: CampaignRun): string {
  const lines = run.attempts.map((a, i) => {
    const result = a.won ? `gewonnen ${'★'.repeat(a.stars).padEnd(3, '·')}` : 'verloren    ';
    return `${String(i + 1).padStart(3)}  ${a.level.padEnd(11)} ${result} +${String(a.reward).padEnd(4)} ${String(a.coins).padStart(5)} Coins  ${a.bought.join(', ')}`;
  });
  lines.push(run.finished ? `Kampagne nach ${run.attempts.length} Versuchen geschafft.` : `Nach ${run.attempts.length} Versuchen nicht geschafft.`);
  return lines.join('\n');
}
