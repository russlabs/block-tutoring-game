import { describe, expect, it } from 'vitest';
import {
  BADGE_LEVEL,
  allFactKeys,
  factKey,
  getStat,
  makeProblem,
  multiplication as m,
  type MultiplicationState,
} from '../src/skills/multiplication';

/** Deterministic rng for repeatable tests. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('multiplication pack', () => {
  it('covers all 91 facts from 0x0 to 12x12', () => {
    const keys = allFactKeys();
    expect(keys).toHaveLength(91);
    expect(new Set(keys).size).toBe(91);
    expect(keys).toContain('12x12');
    expect(keys).toContain('0x0');
  });

  it('stores a pair once, smaller first', () => {
    expect(factKey(8, 7)).toBe('7x8');
    expect(factKey(7, 8)).toBe('7x8');
  });

  it('makes problems with correct answers in both orders', () => {
    const rng = seeded(3);
    for (let i = 0; i < 50; i++) {
      const p = makeProblem('7x8', rng);
      expect(p.answer).toBe('56');
      expect(['7 × 8', '8 × 7']).toContain(p.prompt);
    }
  });

  it('checks answers, ignoring spaces and leading zeros', () => {
    const p = makeProblem('6x7', seeded());
    expect(m.check(p, '42')).toBe(true);
    expect(m.check(p, ' 42 ')).toBe(true);
    expect(m.check(p, '042')).toBe(true);
    expect(m.check(p, '41')).toBe(false);
    expect(m.check(p, '')).toBe(false);
    const z = makeProblem('0x5', seeded());
    expect(m.check(z, '0')).toBe(true);
    expect(m.check(z, '00')).toBe(true);
  });

  it('never repeats the last fact back to back', () => {
    const rng = seeded(7);
    const state = m.initialState();
    let last: string | undefined;
    for (let i = 0; i < 500; i++) {
      const p = m.nextProblem(state, rng, last);
      expect(p.key).not.toBe(last);
      last = p.key;
    }
  });

  it('moves a fact up when right and down when wrong', () => {
    let s = m.initialState();
    const p = makeProblem('7x8', seeded());
    s = m.update(s, { problem: p, given: '56', correct: true, ms: 2000 });
    expect(getStat(s, '7x8')).toMatchObject({ seen: 1, correct: 1, streak: 1, level: 2 });
    s = m.update(s, { problem: p, given: '56', correct: true, ms: 9000 });
    expect(getStat(s, '7x8').level).toBe(3);
    s = m.update(s, { problem: p, given: '54', correct: false, ms: 3000 });
    expect(getStat(s, '7x8')).toMatchObject({ seen: 3, correct: 2, streak: 0, level: 1 });
  });

  it('does not mutate the old state', () => {
    const s = m.initialState();
    m.update(s, { problem: makeProblem('2x3', seeded()), given: '6', correct: true, ms: 1 });
    expect(s.facts).toEqual({});
  });

  it('practises missed facts more often than random', () => {
    let s: MultiplicationState = m.initialState();
    const p = makeProblem('7x8', seeded());
    s = m.update(s, { problem: p, given: '1', correct: false, ms: 1 });
    s = m.update(s, { problem: p, given: '1', correct: false, ms: 1 });
    const rng = seeded(11);
    let hits = 0;
    const n = 2000;
    for (let i = 0; i < n; i++) if (m.nextProblem(s, rng).key === '7x8') hits++;
    // Random alone would be about 1 in 91; weak picking makes it far more common.
    expect(hits / n).toBeGreaterThan(0.3);
  });

  it('awards a times table badge only when every fact in it is solid', () => {
    const s: MultiplicationState = { facts: {} };
    for (let n = 0; n <= 12; n++) {
      s.facts[factKey(5, n)] = { seen: 3, correct: 3, streak: 3, level: BADGE_LEVEL };
    }
    expect(m.badges(s)).toEqual(['times-5']);
    s.facts['5x7'].level = BADGE_LEVEL - 1;
    expect(m.badges(s)).toEqual([]);
  });

  it('gives a block grid hint, and a text hint for zero', () => {
    expect(m.hint({ key: '3x4', prompt: '3 × 4', answer: '12', data: { a: 3, b: 4 } })).toMatchObject({
      kind: 'grid',
      rows: 3,
      cols: 4,
    });
    expect(m.hint({ key: '0x4', prompt: '0 × 4', answer: '0', data: { a: 0, b: 4 } }).kind).toBe('text');
  });
});

import { DEFAULT_PACK_ID, QUEST_CATALOG, SKILL_PACKS } from '../src/skills';

describe('quest catalog', () => {
  it('only lists registered packs as playable, and defaults to a registered pack', () => {
    expect(SKILL_PACKS[DEFAULT_PACK_ID]).toBeDefined();
    for (const q of QUEST_CATALOG) if (q.packId) expect(SKILL_PACKS[q.packId]).toBeDefined();
  });
  it('flips operands for a retry without changing the answer', () => {
    const p = { key: '3x7', prompt: '3 × 7', answer: '21', data: { a: 3, b: 7 } };
    const r = SKILL_PACKS.multiplication.retry!(p);
    expect(r.prompt).toBe('7 × 3');
    expect(r.answer).toBe('21');
  });
});
