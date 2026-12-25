// Screen-flow state (T-004). Pure: the engine decides the questions and verdicts; this only
// records answers in order so the screens can go back, edit, reload and draw the path.
import {
  FULL_FACTS,
  FULL_RULES,
  LEGAL_TEST_STEPS,
  PAGE_FACTS,
  PROVISIONS_2026_11,
  nextFullStep,
  type Answers,
  type Fact,
  type FullAssessmentResult,
  type FullRuleId,
  type Hint,
  type LegalTestStep,
  type ReviewContext,
  type ReviewLevel,
} from "@aag/engine";
import { screenOf, toTicks } from "./screening";

export interface Flow {
  readonly started: boolean;
  readonly company: string;
  readonly tool: string;
  readonly link: string;
  readonly answers: Answers;
  /** Fact ids in the order they were answered. */
  readonly order: readonly string[];
  readonly confirmed: boolean;
  /** Every answer ever given, so going back or changing one never loses the others. */
  readonly memory: Answers;
  /** The answered screen being looked at again: stepping back, or changing from the review. */
  /** The banned-use rows really ticked. */
  readonly ticked: readonly string[];
  readonly editing: { readonly screen: string; readonly from: "walk" | "review" } | null;
  /** The person has seen why nothing was suggested. */
  readonly acknowledged: boolean;
  /** Only when the tool is not public yet: the person's own words about it. */
  readonly description: string;
  /** What an AI read from their page. Suggestions only: never an answer. */
  readonly hints: readonly Hint[];
  /** True while the page is being read. Not restored after a reload. */
  readonly reading: boolean;
  /** The model that did the reading, named in the report (D5.11). */
  readonly model: string;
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
  memory: {},
  ticked: [],
  editing: null,
  acknowledged: false,
  description: "",
  hints: [],
  reading: false,
  disagreed: [],
  model: "",
  expertRequested: false,
  note: "",
};

export type View =
  | { readonly kind: "entry" }
  | { readonly kind: "reading" }
  | { readonly kind: "notice" }
  | { readonly kind: "question"; readonly fact: Fact }
  | { readonly kind: "check"; readonly result: FullAssessmentResult }
  | { readonly kind: "result"; readonly result: FullAssessmentResult };

/** What the review rules know beyond the answers (D13.4). */
function contextOf(flow: Flow): ReviewContext {
  // A banned-use suggestion is met when its row is ticked, even beside other rows.
  const ticked = toTicks(flow.answers, flow.ticked).rows;
  const differs = (h: Hint) =>
    flow.answers[h.factId] !== undefined &&
    flow.answers[h.factId] !== h.value &&
    !ticked.includes(`${h.factId}.${h.value}`);
  return {
    expertRequested: flow.expertRequested,
    disagreements: flow.disagreed,
    unresolvedContradictions: flow.hints.filter(differs).map((h) => h.factId),
  };
}

export function view(flow: Flow): View {
  if (!flow.started) return { kind: "entry" };
  if (flow.reading) return { kind: "reading" };
  if (flow.note && !flow.acknowledged && flow.order.length === 0) return { kind: "notice" };
  if (flow.editing) {
    const id = flow.order.find((f) => screenOf(f) === flow.editing!.screen);
    const fact = id ? factById(id) : undefined;
    if (fact) return { kind: "question", fact };
  }
  const next = nextFullStep(flow.answers, contextOf(flow));
  if (next.kind === "question") return { kind: "question", fact: next.fact };
  return { kind: flow.confirmed ? "result" : "check", result: next.result };
}

/** The answers that are in play: what the engine would ask, in order, and already has. */
function replay(memory: Answers) {
  const answers: Record<string, string> = {};
  const order: string[] = [];
  for (let next = nextFullStep(answers); next.kind === "question"; next = nextFullStep(answers)) {
    const value = memory[next.fact.id];
    if (value === undefined) break;
    answers[next.fact.id] = value;
    order.push(next.fact.id);
  }
  return { answers, order };
}

/** The answered screens, in the order they were asked. */
export const screens = (order: readonly string[]) => [...new Set(order.map(screenOf))];

/** Takes one screen's answers: one question, or all the banned-use ones at once. */
export function answerScreen(flow: Flow, values: Answers, ticked = flow.ticked): Flow {
  nextFullStep(values); // throws InvalidAnswerError for a value that is not an option
  const memory = { ...flow.memory, ...values };
  const played = replay(memory);
  // Stepping back and going on again walks through the later answers one by one.
  let editing: Flow["editing"] = null;
  if (flow.editing?.from === "walk") {
    const list = screens(played.order);
    const next = list[list.indexOf(flow.editing.screen) + 1];
    if (next) editing = { screen: next, from: "walk" };
  }
  return { ...flow, ...played, memory, ticked, editing, confirmed: false };
}

export const answer = (flow: Flow, factId: string, value: string) =>
  answerScreen(flow, { [factId]: value });

/** Opens one answered question from the review. Every other answer stays. */
export function edit(flow: Flow, factId: string): Flow {
  if (!flow.order.includes(factId)) return flow;
  return { ...flow, editing: { screen: screenOf(factId), from: "review" }, confirmed: false };
}

/** One step back, losing nothing. From the first question it is the start page, still filled in. */
export function goBack(flow: Flow): Flow {
  if (flow.editing?.from === "review") return { ...flow, editing: null };
  if (flow.reading) return { ...flow, started: false, reading: false };
  if (view(flow).kind === "result") return { ...flow, confirmed: false };
  const list = screens(flow.order);
  const at = flow.editing ? list.indexOf(flow.editing.screen) : list.length;
  const previous = list[at - 1];
  if (!previous) return { ...flow, started: false, editing: null };
  return { ...flow, editing: { screen: previous, from: "walk" }, confirmed: false };
}

const knownFacts = (ids: unknown) =>
  Array.isArray(ids) ? ids.map(String).filter((id) => PAGE_FACTS.some((f) => f.id === id)) : [];

/** Saved answers, kept only where they still name a real option. */
const knownAnswers = (memory: unknown): Answers =>
  Object.fromEntries(
    Object.entries((memory ?? {}) as Answers).filter(([id, value]) =>
      factById(id)?.options.some((o) => o.value === value),
    ),
  );

const isHint = (hint: Hint) =>
  typeof hint?.quote === "string" &&
  hint.quote.length <= 300 &&
  hint.value !== "unknown" &&
  !!PAGE_FACTS.find((f) => f.id === hint.factId)?.options.some((o) => o.value === hint.value);

export const hintFor = (flow: Flow, factId: string) => flow.hints.find((h) => h.factId === factId);

const NOTES: Readonly<Record<string, string>> = {
  unreadable: "We could not reach that page.",
  "not-allowed":
    "That website does not allow automated reading (its robots.txt says so), so we did not read it.",
  "bad-file": "We could not read that file.",
  unavailable: "Reading pages is not set up here.",
  capped:
    "We can’t read pages right now. Answer the questions instead; you still get a full report.",
  busy: "Too many pages are being read right now.",
  "too-many": "You have started many readings in a short time. Try again in a few minutes.",
  steered: "We took no suggestions from this page. Answer the questions instead.",
  failed: "We couldn’t read it just now. Try again, or answer the questions instead.",
};

const noteFor = (status = "") => (Object.hasOwn(NOTES, status) ? NOTES[status]! : NOTES.failed!);

/** A model id as providers write them; anything else is not printed. It comes back from the browser. */
const modelName = (value: unknown) =>
  typeof value === "string" && /^[\w.:/-]{1,60}$/.test(value) ? value : "";

/** Takes the server's reply. Anything unexpected means no suggestions, never an error screen. */
export function finishReading(flow: Flow, reply: unknown): Flow {
  const data = (reply ?? {}) as {
    status?: string;
    reason?: string;
    /** The server's own sentence for why nothing was read (T-026). */
    message?: unknown;
    hints?: Hint[];
    disagreed?: unknown;
    steered?: unknown;
    truncated?: unknown;
    model?: unknown;
  };
  if (data.status === "ok" && data.steered === true) {
    return { ...flow, reading: false, hints: [], disagreed: [], note: NOTES.steered! };
  }
  if (data.status === "ok" && Array.isArray(data.hints)) {
    const hints = data.hints.filter(isHint);
    const cut = data.truncated === true ? "We read the first part of a very large page. " : "";
    const note = hints.length ? "" : `${cut}We read it, but nothing in it settled a question.`;
    const disagreed = knownFacts(data.disagreed);
    return { ...flow, reading: false, hints, disagreed, note, model: modelName(data.model) };
  }
  // The server names the real reason; it is shown as text, and only a plain sentence is taken.
  if (data.status === "unreadable" && typeof data.message === "string") {
    const message = data.message.trim();
    if (message && message.length <= 400) return { ...flow, reading: false, note: message };
  }
  const why = data.reason === "not-allowed" ? data.reason : data.status;
  return { ...flow, reading: false, note: noteFor(why) };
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
      model: modelName(data.model),
      ticked: (Array.isArray(data.ticked) ? data.ticked : []).filter((r) => typeof r === "string"),
      expertRequested: data.expertRequested === true,
      // A reload during a reading loses it, and says so.
      note: data.reading === true ? NOTES.failed! : String(data.note ?? ""),
    };
    for (const id of data.order ?? []) flow = answer(flow, id, String(data.answers?.[id]));
    const walk = data.editing;
    const editing =
      walk && screens(flow.order).includes(walk.screen)
        ? { screen: walk.screen, from: walk.from === "review" ? "review" : "walk" }
        : null;
    return {
      ...flow,
      editing: editing as Flow["editing"],
      memory: { ...knownAnswers(data.memory), ...flow.answers },
      confirmed: data.confirmed === true,
      acknowledged: data.acknowledged === true,
    };
  } catch {
    return EMPTY_FLOW;
  }
}

/**
 * Who should look at a finished saved check, without replaying every answer the way `restore` does
 * (about 250 ms a report). Same context as the report's own view; a test holds the two equal.
 */
export function reviewLevelOf(saved: string): ReviewLevel | undefined {
  try {
    const data = JSON.parse(saved) as Partial<Flow>;
    const answers = Object.fromEntries(
      Object.entries(data.answers ?? {}).filter(
        ([id, value]) => typeof value === "string" && factById(id),
      ),
    ) as Answers;
    const flow: Flow = {
      ...EMPTY_FLOW,
      answers,
      hints: (data.hints ?? []).filter(isHint),
      disagreed: knownFacts(data.disagreed),
      ticked: (Array.isArray(data.ticked) ? data.ticked : []).filter((r) => typeof r === "string"),
      expertRequested: data.expertRequested === true,
    };
    const step = nextFullStep(answers, contextOf(flow));
    return step.kind === "result" ? step.result.review.level : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Roughly how many screens are left, assuming "no" where it is offered, except at the start,
 * where "no" ends the questions at once. Never a score.
 */
export function estimateRemaining(answers: Answers): number {
  let assumed = { ...answers };
  const left = new Set<string>();
  for (let next = nextFullStep(assumed); next.kind === "question"; next = nextFullStep(assumed)) {
    const { id, options } = next.fact;
    const likely = next.fact.step === "start" ? "yes" : "no";
    const value = options.find((o) => o.value === likely)?.value ?? options[0]!.value;
    assumed = { ...assumed, [id]: value };
    left.add(screenOf(id));
  }
  return left.size;
}

/** The sections a person sees, in the order of the legal test. */
export const STEP_NAMES: Readonly<Record<LegalTestStep, string>> = {
  start: "Basics",
  prohibited: "Banned uses",
  role: "Your role",
  "high-risk": "Risk level",
  exemption: "Exceptions",
  transparency: "Transparency",
  literacy: "AI literacy",
  verdict: "Last details",
};

export type StepState = "done" | "current" | "upcoming";

const ROLE_NAMES: Readonly<Record<string, string>> = {
  provider: "Provider",
  deployer: "Deployer",
  both: "Provider and deployer",
};

export const roleName = (answers: Answers): string | undefined => ROLE_NAMES[answers.role ?? ""];

/** Where the person is among the sections that ask something. */
export function stepStates(current: LegalTestStep | undefined) {
  // AI literacy asks nothing, so it is not a section to walk through.
  const steps = LEGAL_TEST_STEPS.filter((step) => FULL_FACTS.some((f) => f.step === step));
  const at = current ? steps.indexOf(current) : steps.length;
  return steps.map((step, index) => ({
    step,
    state: (index < at ? "done" : index === at ? "current" : "upcoming") as StepState,
  }));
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
  "25-4": "Written agreement with suppliers of parts",
  Art17: "Quality management system",
  Art18: "Keeping documents and logs",
  Art20: "Corrective action and working with authorities",
  Art22: "Authorised representative in the EU for the provider",
  Art23: "Importing a high-risk tool: checks before placing it on the market",
  Art24: "Passing on a high-risk tool: checks before making it available",
  Art43: "Assessment procedure, EU declaration and marking",
  Art72: "Monitoring the tool after sale",
  Art73: "Reporting serious incidents",
  Art53: "General-purpose AI model: documentation, copyright and training summary",
  Art54: "Authorised representative in the EU for a general-purpose AI model",
  Art55: "General-purpose AI model with systemic risk",
  Art60: "Testing in real-world conditions before sale",
  "49-1": "Registering the tool",
  "49-3": "Registering your use",
};

export const provision = (id: string) => PROVISIONS_2026_11.find((p) => p.id === id);

export const ruleTitle = (ruleId: FullRuleId): string => RULE_TITLES[ruleId];

/** Who carries a duty, where the rule names one side. */
export const dutySide = (ruleId: FullRuleId) => FULL_RULES.find((r) => r.id === ruleId)?.appliesTo;

export const factById = (id: string): Fact | undefined => FULL_FACTS.find((f) => f.id === id);
