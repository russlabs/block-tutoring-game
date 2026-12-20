import { SKILL_PACKS } from '../skills';
import { BASE_HEARTS } from '../content/progression';

export const SAVE_VERSION = 1;
export const HISTORY_LIMIT = 2000;

export interface AttemptLog {
  t: string;
  pack: string;
  q: string;
  a: string;
  ok: boolean;
  ms: number;
}

export interface SaveData {
  version: number;
  savedAt: string;
  hero: {
    name: string;
    level: number;
    xp: number;
    maxHearts: number;
    outfit: string;
    unlockedOutfits: string[];
    actions: string[];
  };
  inventory: { emeralds: number; blocks: number };
  village: { buildings: Record<string, number> };
  skills: Record<string, unknown>;
  badges: string[];
  stats: { runs: number; wins: number; tntBlasts: number; gingerAttacks: number; caves: number };
  history: AttemptLog[];
}

export function newSave(heroName: string, now = new Date()): SaveData {
  const skills: Record<string, unknown> = {};
  for (const pack of Object.values(SKILL_PACKS)) skills[pack.id] = pack.initialState();
  return {
    version: SAVE_VERSION,
    savedAt: now.toISOString(),
    hero: {
      name: heroName.trim() || 'Hero',
      level: 1,
      xp: 0,
      maxHearts: BASE_HEARTS,
      outfit: 'default',
      unlockedOutfits: ['default'],
      actions: ['sword', 'tnt'],
    },
    inventory: { emeralds: 0, blocks: 0 },
    village: { buildings: {} },
    skills,
    badges: [],
    stats: { runs: 0, wins: 0, tntBlasts: 0, gingerAttacks: 0, caves: 0 },
    history: [],
  };
}

/** Old-version upgrades go here, keyed by the version they upgrade from. */
const MIGRATIONS: Record<number, (s: any) => any> = {};

export class SaveError extends Error {}

/**
 * Turn untrusted JSON (localStorage or an imported file) into a valid save:
 * runs migrations, then fills any missing fields from a fresh save so an
 * older or partly broken file still loads.
 */
export function parseSave(raw: string): SaveData {
  let data: any;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new SaveError('That file is not a valid save (not JSON).');
  }
  if (!data || typeof data !== 'object' || typeof data.version !== 'number' || !data.hero) {
    throw new SaveError('That file is not a Block Quest save.');
  }
  if (data.version > SAVE_VERSION) {
    throw new SaveError('That save is from a newer version of the game.');
  }
  while (data.version < SAVE_VERSION) {
    const step = MIGRATIONS[data.version];
    if (!step) throw new SaveError(`No upgrade from save version ${data.version}.`);
    data = step(data);
  }

  const base = newSave(String(data.hero.name ?? 'Hero'));
  const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : d);
  const strs = (v: unknown, d: string[]) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : d);

  const save: SaveData = {
    version: SAVE_VERSION,
    savedAt: typeof data.savedAt === 'string' ? data.savedAt : base.savedAt,
    hero: {
      name: base.hero.name.slice(0, 16),
      level: Math.max(1, Math.floor(num(data.hero.level, 1))),
      xp: num(data.hero.xp, 0),
      maxHearts: num(data.hero.maxHearts, base.hero.maxHearts),
      outfit: typeof data.hero.outfit === 'string' ? data.hero.outfit : 'default',
      unlockedOutfits: strs(data.hero.unlockedOutfits, base.hero.unlockedOutfits),
      actions: strs(data.hero.actions, base.hero.actions),
    },
    inventory: {
      emeralds: num(data.inventory?.emeralds, 0),
      blocks: num(data.inventory?.blocks, 0),
    },
    village: { buildings: {} },
    skills: { ...base.skills },
    badges: strs(data.badges, []),
    stats: {
      runs: num(data.stats?.runs, 0),
      wins: num(data.stats?.wins, 0),
      tntBlasts: num(data.stats?.tntBlasts, 0),
      gingerAttacks: num(data.stats?.gingerAttacks, 0),
      caves: num(data.stats?.caves, 0),
    },
    history: Array.isArray(data.history) ? data.history.slice(-HISTORY_LIMIT) : [],
  };
  if (!save.hero.unlockedOutfits.includes('default')) save.hero.unlockedOutfits.unshift('default');
  const b = data.village?.buildings;
  if (b && typeof b === 'object') {
    for (const [k, v] of Object.entries(b)) save.village.buildings[k] = num(v, 0);
  }
  if (data.skills && typeof data.skills === 'object') {
    for (const id of Object.keys(SKILL_PACKS)) {
      const s = data.skills[id];
      if (s && typeof s === 'object') save.skills[id] = s;
    }
  }
  return save;
}

export function serializeSave(save: SaveData, now = new Date()): string {
  return JSON.stringify({ ...save, savedAt: now.toISOString() }, null, 2);
}

export function logAttempt(save: SaveData, entry: AttemptLog): void {
  save.history.push(entry);
  if (save.history.length > HISTORY_LIMIT) save.history.splice(0, save.history.length - HISTORY_LIMIT);
}
