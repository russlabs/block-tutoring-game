/** A random source in [0, 1). Injected so problem picking can be tested. */
export type Rng = () => number;

/** One problem shown on a mob's sign. */
export interface Problem {
  /** Stable id of the fact, used for mastery tracking, e.g. "7x8". */
  key: string;
  /** What the player reads, e.g. "7 × 8". */
  prompt: string;
  /** The expected answer, as the player would type it. */
  answer: string;
  /** Pack-specific data the hint renderer needs. */
  data: Record<string, number>;
}

/** Result of one attempt, fed back into the pack. */
export interface AttemptResult {
  problem: Problem;
  given: string;
  correct: boolean;
  ms: number;
}

/** What the game draws when a problem is missed. */
export type HintVisual =
  | { kind: 'grid'; rows: number; cols: number; caption: string }
  | { kind: 'text'; caption: string };

/**
 * A skill pack generates problems, checks answers and draws hints.
 * Each pack owns its own state block inside the save file, so new packs
 * can be added without touching the battle code.
 */
export interface SkillPack<S = unknown> {
  id: string;
  name: string;
  /** Answers faster than this (ms) count as fast. */
  fastMs: number;
  initialState(): S;
  nextProblem(state: S, rng: Rng, lastKey?: string): Problem;
  check(problem: Problem, given: string): boolean;
  hint(problem: Problem): HintVisual;
  update(state: S, result: AttemptResult): S;
  /** Rebuild a missed problem for a later retry (e.g. flip the operands). Defaults to the same problem. */
  retry?(problem: Problem): Problem;
  /** Friendly text for a badge id this pack awards. */
  badgeLabel(badge: string): string;
  /** Badge ids the player has earned with this state. */
  badges(state: S): string[];
}
