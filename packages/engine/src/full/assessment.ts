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

function outcomeKey(answers: Answers, without: readonly string[] = []): string {
  const obligations = evaluateFullRules(answers);
  const input = { answers, findings: obligations, context: {} };
  return JSON.stringify([
    resultKey(obligations),
    obligations.map((o) => o.variant ?? null),
    ESCALATION_RULES.filter((r) => r.askable && !without.includes(r.id) && r.fires(input)).map(
      (r) => r.id,
    ),
  ]);
}

function isRelevant(answers: Answers, fact: Fact): boolean {
  const keys = new Set(
    fact.options.map((option) => outcomeKey({ ...answers, [fact.id]: option.value })),
  );
  return keys.size >= 2;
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

export function nextFullStep(answers: Answers, context: ReviewContext = {}): NextFullStep {
  assertValidAnswers(answers, FULL_FACTS);
  const fact = FULL_FACTS.find(
    (f) => answers[f.id] === undefined && (isRelevant(answers, f) || askedForTheTask(answers, f)),
  );
  if (fact) return { kind: "question", fact: asked(answers, fact) };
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
