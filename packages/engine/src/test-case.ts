// A test case and its reference answer (D15): the format the expert dashboard exports and the test
// runner plays. Case data comes from files and forms, so it is checked before use.
import { assertValidAnswers } from "./assessment";
import type { ReviewContext, ReviewLevel } from "./escalation";
import type { Answers } from "./facts";
import { FULL_FACTS } from "./full/facts";
import { FULL_RULES, type FullRuleId } from "./full/rules";
import { nextFullStep, type FullAssessmentResult } from "./full/assessment";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { LEGAL_TEST_STEPS, type Role } from "./legal-test";

export const EXPECTED_ROLES = ["provider", "deployer", "both", "unknown"] as const;
export const REVIEW_LEVELS = ["automatic", "compliance-expert", "lawyer"] as const;
export const FINDING_VERDICTS = ["applies", "cannot-tell"] as const;
export type FindingVerdict = (typeof FINDING_VERDICTS)[number];

/** Every part is optional: only what the expert wrote down is compared. */
export interface ReferenceAnswer {
  readonly author: string;
  readonly role?: Role | "unknown";
  readonly review?: ReviewLevel;
  /** Provision ids the assessment must cite. */
  readonly citations?: readonly string[];
  /** Every rule expected to apply or stay open; a rule not named is expected not to apply. */
  readonly findings?: Readonly<Partial<Record<FullRuleId, FindingVerdict>>>;
  readonly notes?: string;
}

export interface TestCase {
  readonly id: string;
  readonly title: string;
  /** A public product page, or an invented description for a product with none. */
  readonly link?: string;
  readonly description?: string;
  /** The text of invented documents. */
  readonly documents?: readonly string[];
  /** The scripted customer: answers keyed by fact, not by question. */
  readonly facts: Answers;
  readonly reference?: ReferenceAnswer;
}

export class InvalidTestCaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidTestCaseError";
  }
}

const TEXT_LIMIT = 8_000;
const MAX_DOCUMENTS = 5;

function text(value: unknown, name: string, limit = TEXT_LIMIT): string | undefined {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string" || value.length > limit) {
    throw new InvalidTestCaseError(`${name} must be text of at most ${limit} characters`);
  }
  return value;
}

const record = (value: unknown, name: string): Record<string, unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new InvalidTestCaseError(`${name} must be an object`);
  }
  return value as Record<string, unknown>;
};

function oneOf<T extends string>(value: unknown, allowed: readonly T[], name: string): T {
  if (!(allowed as readonly unknown[]).includes(value)) {
    throw new InvalidTestCaseError(`${name} must be one of ${allowed.join(", ")}`);
  }
  return value as T;
}

function parseReference(data: unknown): ReferenceAnswer {
  const from = record(data, "reference");
  const author = text(from.author, "reference.author", 200);
  if (!author) throw new InvalidTestCaseError("reference.author is missing");
  const notes = text(from.notes, "reference.notes");
  const citations = from.citations;
  if (citations !== undefined && !Array.isArray(citations)) {
    throw new InvalidTestCaseError("reference.citations must be a list");
  }
  const known = PROVISIONS_2026_11.map((p) => p.id);
  const rules = FULL_RULES.map((r) => r.id);
  const findings =
    from.findings === undefined ? undefined : record(from.findings, "reference.findings");
  return {
    author,
    ...(from.role === undefined ? {} : { role: oneOf(from.role, EXPECTED_ROLES, "role") }),
    ...(from.review === undefined ? {} : { review: oneOf(from.review, REVIEW_LEVELS, "review") }),
    ...(citations ? { citations: citations.map((c) => oneOf(c, known, "citation")) } : {}),
    ...(findings
      ? {
          findings: Object.fromEntries(
            Object.entries(findings).map(([id, verdict]) => [
              oneOf(id, rules, "rule"),
              oneOf(verdict, FINDING_VERDICTS, `verdict of ${id}`),
            ]),
          ),
        }
      : {}),
    ...(notes ? { notes } : {}),
  };
}

export function parseTestCase(data: unknown): TestCase {
  const from = record(data, "test case");
  const id = text(from.id, "id", 100)?.trim();
  const title = text(from.title, "title", 200)?.trim();
  if (!id || !title) throw new InvalidTestCaseError("id and title are required");
  const link = text(from.link, "link", 2_000);
  if (link && !/^https?:\/\/[^\s/]+\S*$/i.test(link)) {
    throw new InvalidTestCaseError("link must be an http or https address");
  }
  const description = text(from.description, "description");
  const documents = from.documents ?? [];
  if (!Array.isArray(documents) || documents.length > MAX_DOCUMENTS) {
    throw new InvalidTestCaseError(`documents must be a list of at most ${MAX_DOCUMENTS}`);
  }
  const texts = documents.flatMap((d) => text(d, "document") ?? []);
  if (!link && !description && texts.length === 0) {
    throw new InvalidTestCaseError("a link, a description or a document is required");
  }
  const facts = record(from.facts, "facts") as Answers;
  assertValidAnswers(facts, FULL_FACTS);
  return {
    id,
    title,
    ...(link ? { link } : {}),
    ...(description ? { description } : {}),
    ...(texts.length ? { documents: texts } : {}),
    facts,
    ...(from.reference === undefined ? {} : { reference: parseReference(from.reference) }),
  };
}

export interface Played {
  readonly questionsAsked: readonly string[];
  readonly answers: Answers;
  /** Questions the script had no answer for; they were answered "I don’t know". */
  readonly unscripted: readonly string[];
  readonly result: FullAssessmentResult;
}

/** Plays the scripted customer to the end. A question with no "unknown" option takes "no". */
export function playCase(facts: Answers, context: ReviewContext = {}): Played {
  const answers: Record<string, string> = {};
  const questionsAsked: string[] = [];
  const unscripted: string[] = [];
  for (;;) {
    const step = nextFullStep(answers, context);
    if (step.kind === "result") {
      return { questionsAsked, answers, unscripted, result: step.result };
    }
    const { id, options } = step.fact;
    let value = facts[id];
    if (value === undefined) {
      unscripted.push(id);
      const fallback = ["unknown", "no"].find((v) => options.some((o) => o.value === v));
      value = fallback ?? options[0]!.value;
    }
    questionsAsked.push(id);
    answers[id] = value;
  }
}

export interface Comparison {
  /** What the reference answer let us check. */
  readonly checked: readonly string[];
  readonly differences: readonly string[];
}

/** Role, each step of the legal test (D13), review level and the articles that must be cited. */
export function compareWithReference(
  result: FullAssessmentResult,
  reference: ReferenceAnswer,
): Comparison {
  const checked: string[] = [];
  const differences: string[] = [];
  const check = (name: string, expected: string, got: string) => {
    checked.push(name);
    if (expected !== got) differences.push(`${name}: expected ${expected}, got ${got}`);
  };
  if (reference.role) check("role", reference.role, result.role);
  if (reference.review) check("review", reference.review, result.review.level);
  const found = result.obligations.filter((o) => o.verdict !== "does-not-apply");
  if (reference.findings) {
    for (const step of LEGAL_TEST_STEPS) {
      const rules = FULL_RULES.filter((rule) => rule.step === step);
      const line = (verdictOf: (id: FullRuleId) => string | undefined) =>
        rules.flatMap(({ id }) => (verdictOf(id) ? [`${id} ${verdictOf(id)}`] : [])).join(", ") ||
        "nothing";
      check(
        `step ${step}`,
        line((id) => reference.findings![id]),
        line((id) => found.find((o) => o.ruleId === id)?.verdict),
      );
    }
  }
  if (reference.citations) {
    const cited = new Set(found.flatMap((o) => o.citations));
    const missing = reference.citations.filter((c) => !cited.has(c));
    check("citations", "none missing", missing.length ? `missing ${missing}` : "none missing");
  }
  return { checked, differences };
}
