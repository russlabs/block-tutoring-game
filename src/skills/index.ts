import { multiplication } from './multiplication';
import type { SkillPack } from './types';

/** Every skill pack the game knows. Add new packs here. */
export const SKILL_PACKS: Record<string, SkillPack<any>> = {
  [multiplication.id]: multiplication,
};

export { multiplication };

export const DEFAULT_PACK_ID = multiplication.id;

/** An entry on the "pick your quest" screen. Packs without a `pack` id are shown as coming soon. */
export interface QuestEntry {
  /** Id of a registered pack, or undefined while the pack is not built yet. */
  packId?: string;
  title: string;
  blurb: string;
}

/** Order here is the order on screen. When a pack is built, set its packId and register it above. */
export const QUEST_CATALOG: QuestEntry[] = [
  { packId: multiplication.id, title: 'Times Tables', blurb: 'Multiply 0 to 12' },
  { title: 'Fractions', blurb: 'Adding and subtracting' },
];
