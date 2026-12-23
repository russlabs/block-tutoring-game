import type { HintVisual, Problem, Rng, SkillPack } from './types';

/**
 * Per-fact mastery, Leitner style: level 0 (new or shaky) to 5 (solid).
 * Facts are stored once per pair, smaller number first ("7x8" also covers 8×7).
 */
export interface FactStat {
  seen: number;
  correct: number;
  streak: number;
  level: number;
}

export interface MultiplicationState {
  facts: Record<string, FactStat>;
}

export const MIN = 0;
export const MAX = 12;
/** Answers faster than this count as "fast" and move a fact up faster. */
export const FAST_MS = 6000;
/** A fact at or above this level counts as known. */
export const KNOWN_LEVEL = 3;
/** A times table badge needs every fact in it at or above this level. */
export const BADGE_LEVEL = 4;
/** Share of problems drawn from weak facts when there are any. */
export const WEAK_SHARE = 0.4;

export function factKey(a: number, b: number): string {
  return a <= b ? `${a}x${b}` : `${b}x${a}`;
}

export function parseKey(key: string): [number, number] {
  const [a, b] = key.split('x').map(Number);
  return [a, b];
}

/** All 91 unique facts from 0×0 to 12×12. */
export function allFactKeys(): string[] {
  const keys: string[] = [];
  for (let a = MIN; a <= MAX; a++) {
    for (let b = a; b <= MAX; b++) keys.push(factKey(a, b));
  }
  return keys;
}

const ALL_KEYS = allFactKeys();

export function getStat(state: MultiplicationState, key: string): FactStat {
  return state.facts[key] ?? { seen: 0, correct: 0, streak: 0, level: 0 };
}

function pick<T>(items: T[], rng: Rng): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))];
}

/**
 * Weighted pick among weak facts: facts he has missed weigh more than ones
 * he has never seen, so practice lands on what actually trips him up.
 */
function pickWeak(state: MultiplicationState, keys: string[], rng: Rng): string {
  const weights = keys.map((k) => {
    const s = getStat(state, k);
    const misses = s.seen - s.correct;
    return 1 + (KNOWN_LEVEL - s.level) + Math.min(misses, 5);
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < keys.length; i++) {
    r -= weights[i];
    if (r < 0) return keys[i];
  }
  return keys[keys.length - 1];
}

export function makeProblem(key: string, rng: Rng): Problem {
  let [a, b] = parseKey(key);
  if (rng() < 0.5) [a, b] = [b, a];
  return { key, prompt: `${a} × ${b}`, answer: String(a * b), data: { a, b } };
}

export const multiplication: SkillPack<MultiplicationState> = {
  fastMs: FAST_MS,
  retry(p) {
    const { a, b } = p.data;
    return { key: p.key, prompt: `${b} × ${a}`, answer: p.answer, data: { a: b, b: a } };
  },
  badgeLabel: (b) => `the ${b.replace('times-', '')}s times table`,
  id: 'multiplication',
  name: 'Multiplication 0 to 12',

  initialState() {
    return { facts: {} };
  },

  nextProblem(state, rng, lastKey) {
    const pool = ALL_KEYS.filter((k) => k !== lastKey);
    // Facts he has seen and is still shaky on.
    const weak = pool.filter((k) => {
      const s = getStat(state, k);
      return s.seen > 0 && s.level < KNOWN_LEVEL;
    });
    const key = weak.length > 0 && rng() < WEAK_SHARE ? pickWeak(state, weak, rng) : pick(pool, rng);
    return makeProblem(key, rng);
  },

  check(problem, given) {
    const cleaned = given.trim().replace(/^0+(?=\d)/, '');
    return cleaned === problem.answer;
  },

  hint(problem): HintVisual {
    const { a, b } = problem.data;
    if (a === 0 || b === 0) {
      return { kind: 'text', caption: `${a} × ${b} = 0. Zero groups of anything is nothing!` };
    }
    return { kind: 'grid', rows: a, cols: b, caption: `${a} rows of ${b} blocks = ${a * b}` };
  },

  update(state, result) {
    const key = result.problem.key;
    const prev = getStat(state, key);
    const fast = result.ms <= FAST_MS;
    const next: FactStat = result.correct
      ? {
          seen: prev.seen + 1,
          correct: prev.correct + 1,
          streak: prev.streak + 1,
          level: Math.min(5, prev.level + (fast ? 2 : 1)),
        }
      : { seen: prev.seen + 1, correct: prev.correct, streak: 0, level: Math.max(0, prev.level - 2) };
    return { ...state, facts: { ...state.facts, [key]: next } };
  },

  badges(state) {
    const earned: string[] = [];
    for (let n = MIN; n <= MAX; n++) {
      let all = true;
      for (let m = MIN; m <= MAX; m++) {
        if (getStat(state, factKey(n, m)).level < BADGE_LEVEL) {
          all = false;
          break;
        }
      }
      if (all) earned.push(`times-${n}`);
    }
    return earned;
  },
};
