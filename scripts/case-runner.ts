// What one test run records (D15): per case and model, the facts read from the text, every
// question and answer, verdicts, citations, escalation, time, tokens and cost.
import {
  compareWithReference,
  playCase,
  readFacts,
  type FullAssessmentResult,
  type Hint,
  type ModelPort,
  type ReviewContext,
  type TestCase,
} from "../packages/engine/src/index";
import { toTicks } from "../apps/web/src/lib/screening";

/** US dollars per million tokens. */
export interface Price {
  readonly input: number;
  readonly output: number;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

/** Nothing when the price of a model is not known, never zero. */
export const costUsd = (usage: Usage, price: Price | undefined): number | null =>
  price ? (usage.inputTokens * price.input + usage.outputTokens * price.output) / 1_000_000 : null;

export type ReadLink = (
  url: string,
) => Promise<{ ok: true; title: string; text: string } | { ok: false; reason: string }>;

const verdictsOf = (result: FullAssessmentResult) =>
  result.obligations.map((o) => ({ rule: o.ruleId, verdict: o.verdict, citations: o.citations }));

const summary = (result: FullAssessmentResult) => ({
  role: result.role,
  review: result.review.level,
  applies: result.obligations.filter((o) => o.verdict === "applies").map((o) => o.ruleId),
  cannotTell: result.obligations.filter((o) => o.verdict === "cannot-tell").map((o) => o.ruleId),
});

/**
 * The same review rules the web app applies to what was read from a page: only asked questions can
 * be contradicted, and a suggestion that one of the ticked banned uses covers is met.
 */
function context(hints: readonly Hint[], disagreed: readonly string[], answers: TestCase["facts"]) {
  const ticked = toTicks(answers).rows;
  const contradicted = hints.filter(
    (h) =>
      answers[h.factId] !== undefined &&
      answers[h.factId] !== h.value &&
      !ticked.includes(`${h.factId}.${h.value}`),
  );
  return {
    disagreements: disagreed,
    unresolvedContradictions: contradicted.map((h) => h.factId),
  } satisfies ReviewContext;
}

export async function runCase(
  model: ModelPort,
  entry: TestCase,
  readLink: ReadLink,
  price?: Price,
) {
  const parts = [entry.description, ...(entry.documents ?? [])];
  if (entry.link) {
    const page = await readLink(entry.link);
    if (!page.ok) throw new Error(`Could not read the link: ${page.reason}`);
    parts.push(page.title, page.text);
  }
  const usage: Usage = { inputTokens: 0, outputTokens: 0 };
  let calls = 0;
  let modelName = "";
  const counted: ModelPort = {
    async complete(request) {
      calls += 1;
      const response = await model.complete(request);
      modelName = response.model;
      usage.inputTokens += response.usage.inputTokens;
      usage.outputTokens += response.usage.outputTokens;
      return response;
    },
  };
  const started = Date.now();
  const read = await readFacts(counted, parts.filter(Boolean).join("\n"));
  const milliseconds = Date.now() - started;

  // The review context changes no question, so the first play tells what gets asked.
  const scripted = playCase(entry.facts);
  const played = playCase(entry.facts, context(read.hints, read.disagreed, scripted.answers));
  const asked = new Set(played.questionsAsked);
  // What a customer who agreed with every suggestion would have been told. The readings still
  // disagreed, so both sides carry that.
  const unsettled = { disagreements: read.disagreed };
  const agreeing = Object.fromEntries(read.hints.map((h) => [h.factId, h.value]));
  const accepted = playCase({ ...entry.facts, ...agreeing }, unsettled).result;
  const before = playCase(entry.facts, unsettled).result;

  return {
    case: entry.id,
    source: modelName,
    milliseconds,
    calls,
    usage,
    costUsd: costUsd(usage, price),
    suggested: read.hints,
    disagreed: read.disagreed,
    // Suggestions the scripted customer answers differently, among the questions they are asked.
    wrong: read.hints
      .filter((h) => asked.has(h.factId) && played.answers[h.factId] !== h.value)
      .map((h) => h.factId),
    questionsAsked: played.questionsAsked,
    answers: played.answers,
    unscripted: played.unscripted,
    role: played.result.role,
    review: played.result.review.level,
    escalations: played.result.review.fired.map((rule) => rule.ruleId),
    verdicts: verdictsOf(played.result),
    ...(entry.reference ? { reference: compareWithReference(played.result, entry.reference) } : {}),
    ifAccepted:
      JSON.stringify(summary(accepted)) === JSON.stringify(summary(before))
        ? null
        : summary(accepted),
  };
}

export type CaseRun = Awaited<ReturnType<typeof runCase>>;
