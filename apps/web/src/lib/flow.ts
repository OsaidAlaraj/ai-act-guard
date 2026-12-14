// Screen-flow state (T-004). Pure: the engine decides the questions and verdicts; this only
// records answers in order so the screens can go back, edit, reload and draw the path.
import {
  FACTS,
  LEGAL_TEST_STEPS,
  PROVISIONS_2026_11,
  RULES,
  STEP_STATUS,
  evaluateRules,
  nextStep,
  type Answers,
  type AssessmentResult,
  type Fact,
  type LegalTestStep,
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
}

export const EMPTY_FLOW: Flow = {
  started: false,
  company: "",
  tool: "",
  link: "",
  answers: {},
  order: [],
  confirmed: false,
};

export type View =
  | { readonly kind: "entry" }
  | { readonly kind: "question"; readonly fact: Fact }
  | { readonly kind: "check"; readonly result: AssessmentResult }
  | { readonly kind: "result"; readonly result: AssessmentResult };

export function view(flow: Flow): View {
  if (!flow.started) return { kind: "entry" };
  const next = nextStep(flow.answers);
  if (next.kind === "question") return { kind: "question", fact: next.fact };
  return { kind: flow.confirmed ? "result" : "check", result: next.result };
}

export function answer(flow: Flow, factId: string, value: string): Flow {
  const answers = { ...flow.answers, [factId]: value };
  nextStep(answers); // throws InvalidAnswerError for a value that is not an option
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

/** Reads a saved flow. Anything unexpected starts over: stored text is not trusted. */
export function restore(saved: string | null): Flow {
  try {
    const data = JSON.parse(saved ?? "") as Partial<Flow>;
    let flow: Flow = {
      ...EMPTY_FLOW,
      started: data.started === true,
      company: String(data.company ?? ""),
      tool: String(data.tool ?? ""),
      link: String(data.link ?? ""),
    };
    for (const id of data.order ?? []) flow = answer(flow, id, String(data.answers?.[id]));
    return { ...flow, confirmed: data.confirmed === true };
  } catch {
    return EMPTY_FLOW;
  }
}

/** Roughly how many questions are left, assuming the first option for each. Never a score. */
export function estimateRemaining(answers: Answers): number {
  let assumed = { ...answers };
  let count = 0;
  for (let next = nextStep(assumed); next.kind === "question"; next = nextStep(assumed)) {
    assumed = { ...assumed, [next.fact.id]: next.fact.options[0]!.value };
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

export type StepState = "done" | "current" | "upcoming" | "not-assessed";

const ROLE_NAMES: Readonly<Record<string, string>> = {
  provider: "Provider",
  deployer: "Deployer",
  both: "Provider and deployer",
};

export const roleName = (answers: Answers): string | undefined => ROLE_NAMES[answers.role ?? ""];

/** The words under a finished step. */
function stepResult(step: LegalTestStep, answers: Answers): string {
  if (step === "start") {
    return answers.usesAi === "yes" ? "Uses AI" : answers.usesAi === "no" ? "Not AI" : "Not known";
  }
  if (step === "role") {
    return roleName(answers) ?? (answers.role === "unknown" ? "Not known" : "Not asked");
  }
  const duties = evaluateRules(answers).filter((o) => o.step === step);
  const applying = duties.filter((o) => o.verdict === "applies").length;
  if (duties.some((o) => o.verdict === "cannot-tell")) {
    if (applying === 0) return "Can’t tell yet";
    return `${applying} ${applying === 1 ? "applies" : "apply"}, more open`;
  }
  if (applying === 0) return "Does not apply";
  if (duties.length === 1) return "Applies";
  return `${applying} ${applying === 1 ? "applies" : "apply"}`;
}

export function stepStates(
  answers: Answers,
): { step: LegalTestStep; state: StepState; result?: string }[] {
  const next = nextStep(answers);
  const current = next.kind === "question" ? next.fact.step : "verdict";
  const currentIndex = LEGAL_TEST_STEPS.indexOf(current);
  return LEGAL_TEST_STEPS.map((step, index) => {
    if (STEP_STATUS[step] === "not-assessed") return { step, state: "not-assessed" };
    if (index < currentIndex) return { step, state: "done", result: stepResult(step, answers) };
    return { step, state: index === currentIndex ? "current" : "upcoming" };
  });
}

/** Plain titles. A rule without one falls back to its first provision, so new rules still show. */
const RULE_TITLES: Readonly<Record<string, string>> = {
  "50-1": "Telling people they are talking to AI",
  "50-2": "Marking AI-generated content",
  "50-3": "Telling people about emotion or biometric recognition",
  "50-4a": "Disclosing deep fakes",
  "50-4b": "Disclosing AI-written public-interest text",
  Art4: "AI literacy",
};

export const provision = (id: string) => PROVISIONS_2026_11.find((p) => p.id === id);

export function ruleTitle(ruleId: string): string {
  const first = RULES.find((r) => r.id === ruleId)?.provisionIds[0];
  return RULE_TITLES[ruleId] ?? (first ? (provision(first)?.title ?? ruleId) : ruleId);
}

export const factById = (id: string): Fact | undefined => FACTS.find((f) => f.id === id);
