import { describe, expect, it } from 'vitest';
import { HISTORY_LIMIT, SAVE_VERSION, SaveError, logAttempt, newSave, parseSave, serializeSave } from '../src/save/schema';
import { addXp, maxHeartsForLevel } from '../src/content/progression';

describe('save format', () => {
  it('round-trips a save', () => {
    const s = newSave('Alex');
    s.hero.level = 4;
    s.inventory.emeralds = 42;
    s.village.buildings.blacksmith = 1;
    s.hero.unlockedOutfits.push('knight');
    s.hero.outfit = 'knight';
    (s.skills.multiplication as any).facts['7x8'] = { seen: 9, correct: 6, streak: 2, level: 3 };
    const back = parseSave(serializeSave(s));
    expect(back.hero).toEqual(s.hero);
    expect(back.inventory).toEqual(s.inventory);
    expect(back.village).toEqual(s.village);
    expect(back.skills).toEqual(s.skills);
    expect(back.version).toBe(SAVE_VERSION);
  });

  it('fills missing fields so a partial save still loads', () => {
    const back = parseSave(JSON.stringify({ version: 1, hero: { name: 'Sam', level: 2 } }));
    expect(back.hero.name).toBe('Sam');
    expect(back.hero.level).toBe(2);
    expect(back.inventory).toEqual({ emeralds: 0, blocks: 0 });
    expect(back.hero.unlockedOutfits).toContain('default');
    expect(back.skills.multiplication).toEqual({ facts: {} });
  });

  it('rejects junk and newer versions with a readable error', () => {
    expect(() => parseSave('not json')).toThrow(SaveError);
    expect(() => parseSave('{"foo":1}')).toThrow(SaveError);
    expect(() => parseSave(JSON.stringify({ version: 99, hero: {} }))).toThrow(/newer/);
  });

  it('cleans bad numbers', () => {
    const back = parseSave(
      JSON.stringify({ version: 1, hero: { name: 'X', level: -5 }, inventory: { emeralds: 'lots', blocks: -1 } }),
    );
    expect(back.hero.level).toBe(1);
    expect(back.inventory).toEqual({ emeralds: 0, blocks: 0 });
  });

  it('caps the attempt history', () => {
    const s = newSave('A');
    for (let i = 0; i < HISTORY_LIMIT + 50; i++) {
      logAttempt(s, { t: '', pack: 'multiplication', q: '2x2', a: '4', ok: true, ms: 1 });
    }
    expect(s.history).toHaveLength(HISTORY_LIMIT);
  });
});

describe('progression', () => {
  it('levels up and carries leftover xp', () => {
    expect(addXp(1, 90, 20)).toEqual({ level: 2, xp: 10, levelsGained: 1 });
    expect(addXp(1, 0, 100 + 200 + 5)).toEqual({ level: 3, xp: 5, levelsGained: 2 });
  });

  it('adds a heart every two levels', () => {
    expect(maxHeartsForLevel(1)).toBe(5);
    expect(maxHeartsForLevel(2)).toBe(5);
    expect(maxHeartsForLevel(3)).toBe(6);
  });
});
