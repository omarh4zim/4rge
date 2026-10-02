/** Levels and ranks (doc 04). One rank per two levels; the last rank is open-ended. */

export const RANK_TITLES = [
  'Seedling',
  'Sprout',
  'Widget Apprentice',
  'Layout Knight',
  'State Wizard',
  'Navigator',
  'App Architect',
  'Flutter Master',
] as const;

export type RankTitle = (typeof RANK_TITLES)[number];

export type RankInfo = {
  level: number;
  rank: RankTitle;
  /** Total XP at which the next level starts. */
  nextLevelXp: number;
  /** 0–100, progress through the current level. */
  progressToNext: number;
};

/** XP needed to reach `level` (level 1 starts at 0). */
export function xpForLevel(level: number): number {
  return 50 * (level - 1) ** 2;
}

export function computeRank(totalXp: number): RankInfo {
  const xp = Math.max(0, Math.floor(totalXp || 0));
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const rank =
    RANK_TITLES[Math.min(Math.floor((level - 1) / 2), RANK_TITLES.length - 1)];
  const base = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const progressToNext = Math.round(((xp - base) / (nextLevelXp - base)) * 100);
  return { level, rank, nextLevelXp, progressToNext };
}
