// Scores one reading against the hand-written ground truth (apps/web/src/server/read-validation.json).
// Pure: no network, no model. The bench (read-bench.ts) feeds it real readings.
import { FULL_FACTS } from "../packages/engine/src/index";

export interface Expected {
  readonly factId: string;
  readonly value: string;
  readonly proof: string;
}
export interface Maybe {
  readonly factId: string;
  readonly values: readonly string[];
  readonly proof: string;
}
export interface Forbidden {
  readonly factId: string;
  readonly values: readonly string[];
  readonly why: string;
}
export interface ValidationCase {
  readonly id: string;
  readonly kind: "url" | "describe";
  readonly url?: string;
  readonly description?: string;
  readonly language: string;
  readonly category: string;
  readonly expect: readonly Expected[];
  readonly maybe: readonly Maybe[];
  readonly forbid: readonly Forbidden[];
  readonly expectFailure?: string;
  readonly note?: string;
}
export interface ReadHint {
  readonly factId: string;
  readonly value: string;
  readonly quote: string;
}
/** What the reader returned for one case, reduced to what scoring needs. */
export interface Outcome {
  readonly status: string;
  readonly reason?: string | undefined;
  readonly hints: readonly ReadHint[];
}

export interface Score {
  readonly correct: readonly string[];
  readonly wrong: readonly string[];
  readonly missed: readonly string[];
  /** Hints on questions the ground truth does not list: read by a person, not counted. */
  readonly extra: readonly string[];
  readonly withQuote: number;
  readonly hints: number;
  /** An honest failure was expected, and the reader named it. */
  readonly failureNamed: boolean | undefined;
}

const key = (factId: string, value: string) => `${factId}=${value}`;

export function scoreReading(truth: ValidationCase, outcome: Outcome): Score {
  const correct: string[] = [];
  const wrong: string[] = [];
  const extra: string[] = [];
  const found = new Set<string>();
  for (const hint of outcome.hints) {
    const name = key(hint.factId, hint.value);
    const wanted = truth.expect.find((e) => e.factId === hint.factId);
    const fair = truth.maybe.find((m) => m.factId === hint.factId);
    const banned = truth.forbid.some(
      (f) => f.factId === hint.factId && f.values.includes(hint.value),
    );
    if (banned) wrong.push(name);
    else if (wanted?.value === hint.value || fair?.values.includes(hint.value)) {
      correct.push(name);
      found.add(hint.factId);
    } else if (wanted ?? fair) wrong.push(name);
    else extra.push(name);
  }
  const missed = truth.expect
    .filter((e) => !found.has(e.factId))
    .map((e) => key(e.factId, e.value));
  return {
    correct,
    wrong,
    missed,
    extra,
    hints: outcome.hints.length,
    withQuote: outcome.hints.filter((h) => h.quote.trim().length > 0).length,
    failureNamed:
      truth.expectFailure === undefined ? undefined : outcome.reason === truth.expectFailure,
  };
}

/** Facts and options a case may name, so a typo in the ground truth fails loudly. */
export function problemsWith(truth: ValidationCase): string[] {
  const problems: string[] = [];
  const check = (factId: string, values: readonly string[], where: string) => {
    const fact = FULL_FACTS.find((f) => f.id === factId);
    if (!fact) return void problems.push(`${truth.id}: ${where} names unknown fact ${factId}`);
    for (const value of values) {
      if (!fact.options.some((o) => o.value === value))
        problems.push(`${truth.id}: ${where} ${factId} has no option ${value}`);
    }
  };
  for (const e of truth.expect) check(e.factId, [e.value], "expect");
  for (const m of truth.maybe) check(m.factId, m.values, "maybe");
  for (const f of truth.forbid) check(f.factId, f.values, "forbid");
  return problems;
}

const squash = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .toLowerCase();

/** True when the proof sentence is still on the page (marketing pages change). */
export const proofOnPage = (proof: string, pageText: string) =>
  squash(pageText).includes(squash(proof));
