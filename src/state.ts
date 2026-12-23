import { newSave, type SaveData } from './save/schema';
import { loadSave, writeSave } from './save/storage';
import { DEFAULT_PACK_ID, SKILL_PACKS } from './skills';
import { maxHeartsForLevel } from './content/progression';
import { BASE_TNT_CHARGE } from './content/progression';

/** The one live save the scenes read and change. */
let current: SaveData | null = loadSave();

export function hasSave(): boolean {
  return current !== null;
}

export function game(): SaveData {
  if (!current) current = newSave('Hero');
  return current;
}

export function startNewGame(name: string): SaveData {
  current = newSave(name);
  persist();
  return current;
}

export function replaceSave(save: SaveData): void {
  current = save;
  persist();
}

/** Recompute derived fields (badges, hearts) and write to localStorage. */
export function persist(): void {
  if (!current) return;
  const badges = new Set(current.badges);
  for (const pack of Object.values(SKILL_PACKS)) {
    for (const b of pack.badges(current.skills[pack.id])) badges.add(b);
  }
  current.badges = [...badges];
  current.hero.maxHearts = maxHeartsForLevel(current.hero.level);
  writeSave(current);
}

export function hasBuilding(id: string): boolean {
  return (game().village.buildings[id] ?? 0) > 0;
}

export function swordDamage(): number {
  return hasBuilding('blacksmith') ? 2 : 1;
}

export function tntCharge(): number {
  return BASE_TNT_CHARGE - (hasBuilding('tntWorkshop') ? 1 : 0);
}

/** Which problem bank the next adventure uses. Lives for the browser session, not in the save. */
let selectedPack = DEFAULT_PACK_ID;

export function selectedPackId(): string {
  return selectedPack;
}

export function selectPack(id: string): void {
  if (SKILL_PACKS[id]) selectedPack = id;
}
