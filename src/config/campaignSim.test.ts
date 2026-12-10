import { describe, expect, it } from 'vitest';
import { formatCampaign, simulateCampaign } from './campaignSim';
import { LEVELS } from './levels';

describe('campaign simulation', () => {
  const run = simulateCampaign();
  // `npm run balance` prints the whole run.
  if (process.env.npm_lifecycle_event === 'balance') console.log(formatCampaign(run));

  it('finishes the campaign', () => {
    expect(run.finished).toBe(true);
    expect(run.attempts.length).toBeLessThanOrEqual(45);
  });

  it('never walls the player: every level falls within a few tries', () => {
    for (const level of LEVELS) {
      const tries = run.attempts.findIndex((a) => a.level === level.id && a.won) - run.attempts.findIndex((a) => a.level === level.id) + 1;
      expect(tries, level.id).toBeLessThanOrEqual(3);
    }
  });

  it('is not a walkover: most levels leave stars to earn on the first win', () => {
    const firstWins = LEVELS.map((level) => run.attempts.find((a) => a.level === level.id && a.won)!);
    expect(firstWins.filter((a) => a.stars === 3).length).toBeLessThanOrEqual(4);
    // The first level of every era is a step up.
    for (const era of ['stone', 'bronze', 'medieval', 'gunpowder', 'industrial', 'modern', 'future']) {
      const opener = LEVELS.find((l) => l.era === era)!;
      expect(firstWins.find((a) => a.level === opener.id)!.stars, opener.id).toBeLessThanOrEqual(2);
    }
  });

  it('can be finished without research, just slower', () => {
    const plain = simulateCampaign(120, { abilities: true, research: false });
    expect(plain.finished).toBe(true);
    // Plays the whole campaign again, up to 120 levels: several seconds on a slow CI runner.
  }, 30_000);

  it('uses the research tree', () => {
    expect(run.save.research.length).toBeGreaterThanOrEqual(6);
  });
});
