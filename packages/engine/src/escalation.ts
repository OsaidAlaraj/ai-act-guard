// Escalation rulebook (D13.3, D13.4, D14). Versioned; the rulebook owner signs it off (open item
// O2). High stakes override confidence: these rules never read a confidence level.
import type { Answers } from "./facts";
import { FULL_FACTS } from "./full/facts";
import type { LegalTestStep, StepVerdict } from "./legal-test";

export const RULEBOOK_VERSION = "2";

export type ReviewLevel = "automatic" | "compliance-expert" | "lawyer";

/** What the caller knows that no answer says. */
export interface ReviewContext {
  readonly expertRequested?: boolean;
  readonly customerCannotHelp?: boolean;
  readonly unresolvedContradictions?: readonly string[];
  /** Fact ids the three extraction runs disagreed on (adr-005). */
  readonly disagreements?: readonly string[];
  /** "I don't know" answers that would change no rule, whatever they were answered instead. */
  readonly moot?: readonly string[];
}

export interface Finding {
  readonly ruleId: string;
  readonly step: LegalTestStep;
  readonly verdict: StepVerdict;
  readonly missingFacts: readonly string[];
}

export interface EscalationInput {
  readonly answers: Answers;
  readonly findings: readonly Finding[];
  readonly context: ReviewContext;
}

export interface EscalationRule {
  readonly id: string;
  readonly level: Exclude<ReviewLevel, "automatic">;
  /** A single answer can fire it, so the flow asks that question when it would (adr-006). */
  readonly askable?: true;
  readonly reason: string;
  /** What the reason is about, added after it. */
  readonly about?: (input: EscalationInput) => string;
  readonly fires: (input: EscalationInput) => boolean;
}

export interface FiredRule {
  readonly ruleId: string;
  readonly level: Exclude<ReviewLevel, "automatic">;
  readonly reason: string;
}

export interface Review {
  readonly level: ReviewLevel;
  readonly rulebookVersion: string;
  readonly fired: readonly FiredRule[];
  /** The customer cannot help further, so the case goes to the expert dashboard (D14). */
  readonly handOver: boolean;
}

const possible = (f: Finding) => f.verdict !== "does-not-apply";
const reached = ({ answers }: EscalationInput) =>
  answers.usesAi !== "no" && answers.euLink !== "no";
const provides = ({ answers }: EscalationInput) =>
  answers.role === "provider" ||
  answers.role === "both" ||
  ["name", "substantial", "purpose", "unknown"].includes(answers.changedTool ?? "");
const deploys = ({ answers }: EscalationInput) =>
  answers.role === "deployer" || answers.role === "both";

/** Questions the readings differed on that the person was asked and could not settle. */
export const unsettledReadings = (answers: Answers, disagreements: readonly string[] = []) =>
  [...new Set(disagreements)].filter((id) => answers[id] === "unknown");

export const ESCALATION_RULES: readonly EscalationRule[] = [
  {
    id: "prohibited-indicator",
    level: "lawyer",
    reason: "A practice Article 5 prohibits may be involved, or we cannot rule it out yet.",
    fires: ({ findings }) => findings.some((f) => f.step === "prohibited" && possible(f)),
  },
  {
    id: "high-risk",
    level: "lawyer",
    reason: "The tool is or may be high-risk, or relies on an exception from being high-risk.",
    fires: ({ findings }) =>
      findings.some((f) => (f.step === "high-risk" || f.step === "exemption") && possible(f)),
  },
  {
    id: "provider-high-risk",
    level: "lawyer",
    reason: "You appear to be the provider of a high-risk system, or may be.",
    fires: (input) =>
      provides(input) && input.findings.some((f) => f.ruleId === "6-2" && possible(f)),
  },
  {
    id: "scope-exclusion",
    level: "lawyer",
    reason:
      "You say the Act does not cover the tool because of how it is used. These exclusions are read narrowly, so a lawyer has to check yours.",
    fires: ({ answers }) =>
      ["military", "research", "prerelease", "personal"].includes(answers.scopeExclusion ?? ""),
  },
  {
    id: "gpai-systemic-risk",
    level: "lawyer",
    reason: "You provide a general-purpose AI model that may carry systemic risk.",
    fires: ({ findings }) => findings.some((f) => f.ruleId === "Art55" && possible(f)),
  },
  {
    id: "gpai-provider",
    level: "compliance-expert",
    reason: "You provide a general-purpose AI model, or may.",
    fires: ({ findings }) => findings.some((f) => f.ruleId === "Art53" && possible(f)),
  },
  {
    id: "biometrics-emotion",
    level: "lawyer",
    askable: true,
    reason: "Biometrics or emotion recognition is involved.",
    fires: (input) =>
      reached(input) &&
      (input.answers.emotionOrBiometric === "yes" ||
        ["scraping", "sensitive", "remote-id", "several"].includes(
          input.answers.p5Biometric ?? "",
        ) ||
        ["yes", "medical-safety"].includes(input.answers.p5Emotion ?? "")),
  },
  {
    id: "public-deployer",
    level: "lawyer",
    askable: true,
    reason: "A public body or a provider of a public or essential service is using the tool.",
    fires: (input) =>
      reached(input) &&
      deploys(input) &&
      ["authority", "public-service"].includes(input.answers.publicSector ?? ""),
  },
  {
    id: "sector-or-jurisdictions",
    level: "lawyer",
    askable: true,
    reason: "Several countries or sector rules are involved, so other laws may interact.",
    fires: (input) => reached(input) && input.answers.sectorOrCountries === "yes",
  },
  {
    id: "user-asks",
    level: "lawyer",
    reason: "You asked to talk to an expert.",
    fires: ({ context }) => context.expertRequested === true,
  },
  {
    id: "disagreement",
    level: "lawyer",
    reason: "The AI read your material three times and got different answers about:",
    about: ({ answers, context }) =>
      unsettledReadings(answers, context.disagreements)
        .map((id) => FULL_FACTS.find((f) => f.id === id)?.question ?? id)
        .join(" "),
    fires: ({ answers, context }) => unsettledReadings(answers, context.disagreements).length > 0,
  },
  {
    id: "missing-evidence",
    level: "compliance-expert",
    reason: "Some findings are open because information is missing.",
    fires: ({ findings }) =>
      findings.some((f) => f.verdict === "cannot-tell" || f.missingFacts.length > 0),
  },
  {
    id: "unclear-answers",
    level: "compliance-expert",
    reason: "At least one question was answered with “I don’t know”.",
    fires: ({ answers, context }) =>
      Object.entries(answers).some(
        ([id, value]) => value === "unknown" && !context.moot?.includes(id),
      ),
  },
  {
    id: "contradiction",
    level: "compliance-expert",
    reason: "Your answers and the other material contradict each other, and this is not resolved.",
    fires: ({ context }) => (context.unresolvedContradictions?.length ?? 0) > 0,
  },
  {
    id: "customer-cannot-help",
    level: "compliance-expert",
    reason: "You could not add more information, so an expert takes the case over.",
    fires: ({ context }) => context.customerCannotHelp === true,
  },
];

export function reviewAssessment(
  answers: Answers,
  findings: readonly Finding[],
  context: ReviewContext = {},
): Review {
  const input = { answers, findings, context };
  const fired = ESCALATION_RULES.filter((rule) => rule.fires(input)).map(
    ({ id, level, reason, about }) => ({
      ruleId: id,
      level,
      reason: about ? `${reason} ${about(input)}` : reason,
    }),
  );
  return {
    level: fired.some((f) => f.level === "lawyer")
      ? "lawyer"
      : fired.length > 0
        ? "compliance-expert"
        : "automatic",
    rulebookVersion: RULEBOOK_VERSION,
    fired,
    handOver: context.customerCannotHelp === true,
  };
}
