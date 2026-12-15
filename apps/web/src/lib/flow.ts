// Screen-flow state (T-004). Pure: the engine decides the questions and verdicts; this only
// records answers in order so the screens can go back, edit, reload and draw the path.
import {
  FULL_FACTS,
  FULL_RULES,
  LEGAL_TEST_STEPS,
  PAGE_FACTS,
  PROVISIONS_2026_11,
  evaluateFullRules,
  nextFullStep,
  type Answers,
  type Fact,
  type FullAssessmentResult,
  type FullRuleId,
  type Hint,
  type LegalTestStep,
  type ReviewContext,
} from "@aag/engine";

export interface Flow {
  readonly started: boolean;
  readonly company: string;
  readonly tool: string;
  readonly link: string;
  readonly answers: Answers;
  /** Fact ids in the order they were answered. */
  readonly order: readonly string[];
  readonly confirmed: boolean;
  /** Only when the tool is not public yet: the person's own words about it. */
  readonly description: string;
  /** What an AI read from their page. Suggestions only: never an answer. */
  readonly hints: readonly Hint[];
  /** True while the page is being read. Not restored after a reload. */
  readonly reading: boolean;
  /** Facts the three readings disagreed on: a reason for expert review. */
  readonly disagreed: readonly string[];
  /** The person asked for an expert (D5.11, D13.4). */
  readonly expertRequested: boolean;
  /** Why nothing is suggested, when a page or description was given. */
  readonly note: string;
}

export const EMPTY_FLOW: Flow = {
  started: false,
  company: "",
  tool: "",
  link: "",
  answers: {},
  order: [],
  confirmed: false,
  description: "",
  hints: [],
  reading: false,
  disagreed: [],
  expertRequested: false,
  note: "",
};

export type View =
  | { readonly kind: "entry" }
  | { readonly kind: "reading" }
  | { readonly kind: "question"; readonly fact: Fact }
  | { readonly kind: "check"; readonly result: FullAssessmentResult }
  | { readonly kind: "result"; readonly result: FullAssessmentResult };

/** What the review rules know beyond the answers (D13.4). */
function contextOf(flow: Flow): ReviewContext {
  const differs = (h: Hint) =>
    flow.answers[h.factId] !== undefined && flow.answers[h.factId] !== h.value;
  return {
    expertRequested: flow.expertRequested,
    disagreements: flow.disagreed,
    unresolvedContradictions: flow.hints.filter(differs).map((h) => h.factId),
  };
}

export function view(flow: Flow): View {
  if (!flow.started) return { kind: "entry" };
  if (flow.reading) return { kind: "reading" };
  const next = nextFullStep(flow.answers, contextOf(flow));
  if (next.kind === "question") return { kind: "question", fact: next.fact };
  return { kind: flow.confirmed ? "result" : "check", result: next.result };
}

export function answer(flow: Flow, factId: string, value: string): Flow {
  const answers = { ...flow.answers, [factId]: value };
  nextFullStep(answers); // throws InvalidAnswerError for a value that is not an option
  return {
    ...flow,
    answers,
    order: [...flow.order.filter((id) => id !== factId), factId],
    confirmed: false,
  };
}

/** Drops this answer and every later one, so the engine asks again from there. */
export function editFrom(flow: Flow, factId: string): Flow {
  const index = flow.order.indexOf(factId);
  if (index < 0) return flow;
  const order = flow.order.slice(0, index);
  const answers = Object.fromEntries(order.map((id) => [id, flow.answers[id]!]));
  return { ...flow, order, answers, confirmed: false };
}

const knownFacts = (ids: unknown) =>
  Array.isArray(ids) ? ids.map(String).filter((id) => PAGE_FACTS.some((f) => f.id === id)) : [];

const isHint = (hint: Hint) =>
  typeof hint?.quote === "string" &&
  hint.quote.length <= 300 &&
  hint.value !== "unknown" &&
  !!PAGE_FACTS.find((f) => f.id === hint.factId)?.options.some((o) => o.value === hint.value);

export const hintFor = (flow: Flow, factId: string) => flow.hints.find((h) => h.factId === factId);

const NOTES: Readonly<Record<string, string>> = {
  unreadable: "We could not read that page, so nothing is suggested.",
  "bad-file": "We could not read that file, so nothing is suggested.",
  unavailable: "Reading pages is not set up here, so nothing is suggested.",
  capped: "The reading limit is reached, so nothing is suggested.",
  busy: "Too many pages are being read right now, so nothing is suggested.",
  failed: "Reading did not work this time, so nothing is suggested.",
};

const noteFor = (status = "") => (Object.hasOwn(NOTES, status) ? NOTES[status]! : NOTES.failed!);

/** Takes the server's reply. Anything unexpected means no suggestions, never an error screen. */
export function finishReading(flow: Flow, reply: unknown): Flow {
  const data = (reply ?? {}) as { status?: string; hints?: Hint[]; disagreed?: unknown };
  if (data.status === "ok" && Array.isArray(data.hints)) {
    const hints = data.hints.filter(isHint);
    const note = hints.length ? "" : "Nothing on it settled a question, so nothing is suggested.";
    const disagreed = knownFacts(data.disagreed);
    return { ...flow, reading: false, hints, disagreed, note };
  }
  return { ...flow, reading: false, note: noteFor(data.status) };
}

/** Reads a saved flow. Anything unexpected starts over: stored text is not trusted. */
export function restore(saved: string | null): Flow {
  try {
    const data = JSON.parse(saved ?? "") as Partial<Flow>;
    let flow: Flow = {
      ...EMPTY_FLOW,
      started: data.started === true,
      // The same ceilings as the form, for text that did not come through it.
      company: String(data.company ?? "").slice(0, 200),
      tool: String(data.tool ?? "").slice(0, 200),
      link: String(data.link ?? "").slice(0, 2_000),
      description: String(data.description ?? "").slice(0, 2_000),
      hints: (data.hints ?? []).filter(isHint),
      disagreed: knownFacts(data.disagreed),
      expertRequested: data.expertRequested === true,
      // A reload during a reading loses it, and says so.
      note: data.reading === true ? NOTES.failed! : String(data.note ?? ""),
    };
    for (const id of data.order ?? []) flow = answer(flow, id, String(data.answers?.[id]));
    return { ...flow, confirmed: data.confirmed === true };
  } catch {
    return EMPTY_FLOW;
  }
}

/**
 * Roughly how many questions are left, assuming "no" where it is offered, except at the start,
 * where "no" ends the questions at once. Never a score.
 */
export function estimateRemaining(answers: Answers): number {
  let assumed = { ...answers };
  let count = 0;
  for (let next = nextFullStep(assumed); next.kind === "question"; next = nextFullStep(assumed)) {
    const { id, options } = next.fact;
    const likely = next.fact.step === "start" ? "yes" : "no";
    const value = options.find((o) => o.value === likely)?.value ?? options[0]!.value;
    assumed = { ...assumed, [id]: value };
    count += 1;
  }
  return count;
}

export const STEP_NAMES: Readonly<Record<LegalTestStep, string>> = {
  start: "Start",
  prohibited: "Prohibited?",
  role: "Your role",
  "high-risk": "High-risk?",
  exemption: "Exemption?",
  transparency: "Transparency",
  literacy: "AI literacy",
  verdict: "Result",
};

export type StepState = "done" | "current" | "upcoming";

const ROLE_NAMES: Readonly<Record<string, string>> = {
  provider: "Provider",
  deployer: "Deployer",
  both: "Provider and deployer",
};

export const roleName = (answers: Answers): string | undefined => ROLE_NAMES[answers.role ?? ""];

/** What "applies" means at the steps that are not about a duty. */
const FOUND: Partial<Record<LegalTestStep, string>> = {
  start: "In scope",
  prohibited: "Possibly banned",
  "high-risk": "High-risk",
  exemption: "May apply",
};

/** The words under a finished step. */
function stepResult(step: LegalTestStep, answers: Answers): string {
  if (step === "role") {
    return roleName(answers) ?? (answers.role === "unknown" ? "Not known" : "Not asked");
  }
  const duties = evaluateFullRules(answers).filter((o) => o.step === step);
  const applying = duties.filter((o) => o.verdict === "applies").length;
  if (duties.some((o) => o.verdict === "cannot-tell")) {
    if (applying === 0) return "Can’t tell yet";
    return `${applying} ${applying === 1 ? "applies" : "apply"}, more open`;
  }
  if (applying === 0) return "Does not apply";
  if (FOUND[step]) return FOUND[step];
  if (duties.length === 1) return "Applies";
  return `${applying} ${applying === 1 ? "applies" : "apply"}`;
}

export function stepStates(
  answers: Answers,
): { step: LegalTestStep; state: StepState; result?: string }[] {
  const next = nextFullStep(answers);
  const current = next.kind === "question" ? next.fact.step : "verdict";
  const currentIndex = LEGAL_TEST_STEPS.indexOf(current);
  return LEGAL_TEST_STEPS.map((step, index) => {
    if (index < currentIndex) return { step, state: "done", result: stepResult(step, answers) };
    return { step, state: index === currentIndex ? "current" : "upcoming" };
  });
}

/** Plain titles. Typed by rule id, so a new engine rule does not build until it has one. */
const RULE_TITLES: Readonly<Record<FullRuleId, string>> = {
  "2-scope": "The AI Act reaches this tool",
  "5-1-a": "Possible banned practice: manipulative techniques",
  "5-1-b": "Possible banned practice: exploiting vulnerable people",
  "5-1-ba": "Possible banned practice: intimate imagery without consent",
  "5-1-bb": "Possible banned practice: child sexual abuse material",
  "5-1-c": "Possible banned practice: social scoring",
  "5-1-d": "Possible banned practice: predicting crime from profiles",
  "5-1-e": "Possible banned practice: scraping faces",
  "5-1-f": "Possible banned practice: emotion reading at work or school (not medical or safety)",
  "5-1-g": "Possible banned practice: sorting by sensitive traits",
  "5-1-h": "Possible banned practice: live remote identification by law enforcement",
  "25-1": "Becoming the provider",
  "6-2": "High-risk system",
  "6-3": "Possible exception from high-risk",
  "6-4": "Documenting the exception",
  "50-1": "Telling people they are talking to AI",
  "50-2": "Marking AI-generated content",
  "50-3": "Telling people about emotion recognition or biometric categorisation",
  "50-4a": "Disclosing deep fakes",
  "50-4b": "Disclosing AI-written public-interest text",
  Art4: "AI literacy",
  Art9: "Risk management",
  Art10: "Data and data governance",
  Art11: "Technical documentation",
  Art12: "Automatic event records",
  Art13: "Instructions for deployers",
  Art14: "Human oversight",
  Art15: "Accuracy, robustness and security",
  Art16: "The provider’s other duties",
  Art26: "Duties when using a high-risk tool",
  Art27: "Fundamental rights impact assessment",
  Art86: "Explaining significant decisions on request",
  "49-1": "Registering the tool",
  "49-3": "Registering your use",
};

export const provision = (id: string) => PROVISIONS_2026_11.find((p) => p.id === id);

export const ruleTitle = (ruleId: FullRuleId): string => RULE_TITLES[ruleId];

/** Who carries a duty, where the rule names one side. */
export const dutySide = (ruleId: FullRuleId) => FULL_RULES.find((r) => r.id === ruleId)?.appliesTo;

export const factById = (id: string): Fact | undefined => FULL_FACTS.find((f) => f.id === id);
