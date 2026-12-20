import { multiplication } from './multiplication';
import type { SkillPack } from './types';

/** Every skill pack the game knows. Add new packs here. */
export const SKILL_PACKS: Record<string, SkillPack<any>> = {
  [multiplication.id]: multiplication,
};

export { multiplication };
