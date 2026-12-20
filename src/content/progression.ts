export const XP_PER_CORRECT = 10;
export const XP_PER_BOSS = 50;
export const BLOCKS_PER_CORRECT = 3;
export const BASE_HEARTS = 5;
export const BASE_TNT_CHARGE = 5;
/** Critical (fast) hits needed to call in the GINGER ATTACK cat. */
export const GINGER_CHARGE = 4;
/** Three special attacks (TNT or Ginger Attack) in one run open the hidden cave chest. */
export const CAVE_SPECIAL_COUNT = 3;
export const CAVE_EMERALDS = 15;
export const CAVE_BLOCKS = 25;

export function xpForNextLevel(level: number): number {
  return 100 * level;
}

/** +1 heart every 2 levels. */
export function maxHeartsForLevel(level: number): number {
  return BASE_HEARTS + Math.floor((level - 1) / 2);
}

/** Apply XP and return the new level and leftover XP. */
export function addXp(level: number, xp: number, gained: number): { level: number; xp: number; levelsGained: number } {
  let l = level;
  let x = xp + gained;
  let levelsGained = 0;
  while (x >= xpForNextLevel(l)) {
    x -= xpForNextLevel(l);
    l += 1;
    levelsGained += 1;
  }
  return { level: l, xp: x, levelsGained };
}
