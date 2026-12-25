// The full-track flow (adr-006): same relevance rule as adr-004, over reason variants and the
// escalation rules a single answer can fire.
import { assertValidAnswers, type StepResult } from "../assessment";
import {
  ESCALATION_RULES,
  reviewAssessment,
  type FiredRule,
  type Review,
  type ReviewContext,
} from "../escalation";
import type { Answers, Fact } from "../facts";
import { LEGAL_CONTENT_VERSION } from "../knowledge/aia-2026-11";
import { LEGAL_TEST_STEPS, type LegalTestStep, type Role } from "../legal-test";
import { resultKey } from "../rules";
import { UnscriptedQuestionError } from "../runner";
import { FULL_FACTS } from "./facts";
import { evaluateFullRules, fullRole, type FullObligation, type FullRuleId } from "./rules";

export interface MemoFact {
  readonly factId: string;
  readonly step: LegalTestStep;
  readonly question: string;
  readonly answer: string;
  readonly evidence: "your answer";
}

/** The reasoning memo (D13.1): facts with evidence, each step's findings, what fired. */
export interface Memo {
  readonly facts: readonly MemoFact[];
  readonly steps: readonly {
    readonly step: LegalTestStep;
    readonly findings: readonly FullRuleId[];
  }[];
  readonly escalations: readonly FiredRule[];
}

export interface FullAssessmentResult {
  readonly legalContentVersion: string;
  readonly steps: readonly StepResult[];
  readonly obligations: readonly FullObligation[];
  readonly review: Review;
  readonly role: Role | "unknown";
  readonly memo: Memo;
}

export type NextFullStep =
  | { readonly kind: "question"; readonly fact: Fact }
  | { readonly kind: "result"; readonly result: FullAssessmentResult };

/** The same answers however their keys are ordered: the key the two caches below share. */
const sameAnswers = (answers: Answers): string =>
  JSON.stringify(Object.entries(answers).sort(([x], [y]) => (x < y ? -1 : 1)));

const RULES_CACHE = new Map<string, readonly FullObligation[]>();

/** evaluateFullRules, remembered: ranking asks about the same answer sets many times over. */
function rulesFor(answers: Answers): readonly FullObligation[] {
  const key = sameAnswers(answers);
  const hit = RULES_CACHE.get(key);
  if (hit) return hit;
  const fresh = evaluateFullRules(answers);
  if (RULES_CACHE.size > 20000) RULES_CACHE.clear();
  RULES_CACHE.set(key, fresh);
  return fresh;
}

const KEYS_CACHE = new Map<string, string>();

/** For tests: forget everything remembered, to show the answers do not depend on it. */
export function clearRankingCaches(): void {
  RULES_CACHE.clear();
  KEYS_CACHE.clear();
}

function outcomeKey(answers: Answers, without: readonly string[] = []): string {
  const memo = without.length === 0;
  const cacheKey = memo ? sameAnswers(answers) : "";
  const seen = memo ? KEYS_CACHE.get(cacheKey) : undefined;
  if (seen !== undefined) return seen;
  const obligations = rulesFor(answers);
  const input = { answers, findings: obligations, context: {} };
  const key = JSON.stringify([
    resultKey(obligations),
    obligations.map((o) => o.variant ?? null),
    ESCALATION_RULES.filter((r) => r.askable && !without.includes(r.id) && r.fires(input)).map(
      (r) => r.id,
    ),
  ]);
  if (memo) {
    if (KEYS_CACHE.size > 20000) KEYS_CACHE.clear();
    KEYS_CACHE.set(cacheKey, key);
  }
  return key;
}

/**
 * A firm that bought its tool gets the same verdicts whoever talks to it, but not the same to-do:
 * it checks the vendor's AI notice when its customers do. So it is asked all the same (J12).
 */
const askedForTheTask = (answers: Answers, fact: Fact): boolean =>
  fact.id === "interaction" && answers.role === "deployer" && answers.usesAi === "yes";

/**
 * "I don't know" answers no rule depends on. Being a public body does not count on its own: it
 * matters where a duty depends on it, which the obligations already show (J13).
 */
function mootUnknowns(answers: Answers): string[] {
  return FULL_FACTS.filter((fact) => {
    if (answers[fact.id] !== "unknown") return false;
    const keys = fact.options.map((option) =>
      outcomeKey({ ...answers, [fact.id]: option.value }, ["public-deployer"]),
    );
    return new Set(keys).size < 2;
  }).map((fact) => fact.id);
}

const PUBLIC_BODY_LOW_RISK = "Public bodies should have an expert look at their AI tools.";

/** The question as it is put here: the high-risk duties are beside the point for other tools. */
function asked(answers: Answers, fact: Fact): Fact {
  if (fact.id !== "publicSector") return fact;
  const high = evaluateFullRules(answers).find((o) => o.ruleId === "6-2");
  return high?.verdict === "does-not-apply" ? { ...fact, help: PUBLIC_BODY_LOW_RISK } : fact;
}

function memo(answers: Answers, obligations: readonly FullObligation[], review: Review): Memo {
  return {
    facts: FULL_FACTS.flatMap((fact) => {
      const option = fact.options.find((o) => o.value === answers[fact.id]);
      if (!option) return [];
      const { id: factId, step, question } = fact;
      return [{ factId, step, question, answer: option.label, evidence: "your answer" as const }];
    }),
    steps: LEGAL_TEST_STEPS.map((step) => ({
      step,
      findings: obligations.filter((o) => o.step === step).map((o) => o.ruleId),
    })),
    escalations: review.fired,
  };
}

/** One question the engine could ask next, with the open rules it could settle. */
export interface RankedQuestion {
  readonly fact: Fact;
  /** The rules that are "can't tell yet" now and that some answer to this question would settle. */
  readonly settles: readonly FullRuleId[];
  /** Over all its answers, how many (rule, answer) pairs it settles: the tie-break. */
  readonly spread: number;
}

/** How many combined answers to the other open questions are tried before falling back to one at a time. */
const COMBINATION_LIMIT = 81;

/**
 * Does `fact` stay worth asking whatever the others are answered? Every combination of their
 * answers is tried while there are few enough; past that, each answer on its own.
 */
function staysWorthAsking(
  fact: Fact,
  others: readonly Fact[],
  answers: Answers,
  worthAsking: (given: Answers, fact: Fact) => boolean,
): boolean {
  const combos = others.reduce((n, other) => n * other.options.length, 1);
  if (combos > COMBINATION_LIMIT) {
    return others.every((other) =>
      other.options.every((option) => worthAsking({ ...answers, [other.id]: option.value }, fact)),
    );
  }
  const check = (i: number, given: Answers): boolean => {
    const other = others[i];
    if (!other) return worthAsking(given, fact);
    return other.options.every((option) => check(i + 1, { ...given, [other.id]: option.value }));
  };
  return check(0, answers);
}

/**
 * The questions worth asking now, best first (T-052). They come from the earliest step of the legal
 * test that still has one, so the flow keeps its fixed order of steps (D13.1). Within that step the
 * question that could settle the most open rules goes first; ties keep the catalogue order, so the
 * same answers always give the same next question. A question is worth asking when an answer to it
 * changes a verdict, a reason or an escalation, or it fills in the to-do (J12).
 */
export function rankedQuestions(answers: Answers): readonly RankedQuestion[] {
  const now = rulesFor(answers);
  const open = now.filter((o) => o.verdict === "cannot-tell").map((o) => o.ruleId);
  const worthAsking = (given: Answers, fact: Fact): boolean => {
    const keys = new Set(
      fact.options.map((option) => outcomeKey({ ...given, [fact.id]: option.value }, [])),
    );
    return keys.size >= 2 || askedForTheTask(given, fact);
  };
  for (const step of LEGAL_TEST_STEPS) {
    const candidates = FULL_FACTS.filter(
      (fact) => fact.step === step && answers[fact.id] === undefined && worthAsking(answers, fact),
    );
    if (!candidates.length) continue;
    const scored = candidates.map((fact): RankedQuestion => {
      const settles = new Set<FullRuleId>();
      let spread = 0;
      for (const option of fact.options) {
        if (option.value === "unknown") continue;
        const obligations = rulesFor({ ...answers, [fact.id]: option.value });
        for (const id of open) {
          if (obligations.find((o) => o.ruleId === id)?.verdict === "cannot-tell") continue;
          settles.add(id);
          spread += 1;
        }
      }
      return { fact, settles: [...settles], spread };
    });
    // Array.prototype.sort is stable, so equal scores keep the catalogue order.
    scored.sort((x, y) => y.settles.length - x.settles.length || y.spread - x.spread);
    // A question whose own relevance hangs on another open question in this step is never pulled
    // ahead of that one: the head is the best-scoring question that is worth asking whatever the
    // others are answered, or else the first in the catalogue.
    const head =
      scored.find((q) =>
        staysWorthAsking(
          q.fact,
          candidates.filter((other) => other !== q.fact),
          answers,
          worthAsking,
        ),
      ) ?? scored.find((q) => q.fact === candidates[0]);
    return head ? [head, ...scored.filter((q) => q !== head)] : scored;
  }
  return [];
}

export function nextFullStep(answers: Answers, context: ReviewContext = {}): NextFullStep {
  assertValidAnswers(answers, FULL_FACTS);
  const best = rankedQuestions(answers)[0];
  if (best) return { kind: "question", fact: asked(answers, best.fact) };
  const obligations = evaluateFullRules(answers);
  const review = reviewAssessment(answers, obligations, {
    ...context,
    moot: mootUnknowns(answers),
  });
  return {
    kind: "result",
    result: {
      legalContentVersion: LEGAL_CONTENT_VERSION,
      steps: LEGAL_TEST_STEPS.map((step) => ({ step, status: "assessed" })),
      obligations,
      review,
      role: fullRole(answers),
      memo: memo(answers, obligations, review),
    },
  };
}

export interface FullRun {
  readonly questionsAsked: readonly string[];
  readonly result: FullAssessmentResult;
}

/** Scripted customer for the full track (D15). */
export function runFull(script: Answers, context: ReviewContext = {}): FullRun {
  const answers: Record<string, string> = {};
  const questionsAsked: string[] = [];
  for (;;) {
    const step = nextFullStep(answers, context);
    if (step.kind === "result") return { questionsAsked, result: step.result };
    const value = script[step.fact.id];
    if (value === undefined) throw new UnscriptedQuestionError(step.fact.id);
    questionsAsked.push(step.fact.id);
    answers[step.fact.id] = value;
  }
}
