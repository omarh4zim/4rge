import { describe, it, expect } from 'vitest';
import { computeRank, xpForLevel, RANK_TITLES } from '../lib/gamification/rank';

describe('computeRank', () => {
  it('starts at level 1, Seedling', () => {
    expect(computeRank(0)).toEqual({
      level: 1,
      rank: 'Seedling',
      nextLevelXp: 50,
      progressToNext: 0,
    });
  });

  it('levels follow floor(sqrt(xp/50)) + 1', () => {
    expect(computeRank(49).level).toBe(1);
    expect(computeRank(50).level).toBe(2);
    expect(computeRank(199).level).toBe(2);
    expect(computeRank(200).level).toBe(3);
  });

  it('one rank per two levels', () => {
    expect(computeRank(xpForLevel(2)).rank).toBe('Seedling');
    expect(computeRank(xpForLevel(3)).rank).toBe('Sprout');
    expect(computeRank(xpForLevel(5)).rank).toBe('Widget Apprentice');
  });

  it('Flutter Master from level 15 and stays there', () => {
    expect(computeRank(xpForLevel(14)).rank).toBe('App Architect');
    expect(computeRank(xpForLevel(15)).rank).toBe('Flutter Master');
    expect(computeRank(10_000_000).rank).toBe(RANK_TITLES.at(-1));
  });

  it('progress through the level is 0–100', () => {
    expect(computeRank(25).progressToNext).toBe(50);
    expect(computeRank(-5).level).toBe(1);
  });
});
