// Full-track rules (adr-006): scope, Art. 5 screen, role change, Art. 6 and Annex III, duties per
// role. The Art. 50 and Art. 4 rules are the transparency track's own, gated on scope.
import { confidenceFor } from "../confidence";
import type { Answers } from "../facts";
import type { LegalTestStep, Role } from "../legal-test";
import {
  JUDGEMENT_FACTS,
  RULES,
  answered,
  evaluateRules,
  type ObligationResult,
  type Outcome,
  type RuleId,
} from "../rules";

const PROHIBITED = {
  "5-1-a": ["p5Manipulation", ["manipulation", "both"]],
  "5-1-b": ["p5Manipulation", ["vulnerability", "both"]],
  "5-1-ba": ["p5Sexual", ["intimate", "both"]],
  "5-1-bb": ["p5Sexual", ["children", "both"]],
  "5-1-c": ["p5Scoring", ["social", "both"]],
  "5-1-d": ["p5Scoring", ["crime", "both"]],
  "5-1-e": ["p5Biometric", ["scraping", "several"]],
  "5-1-f": ["p5Emotion", ["yes"]],
  "5-1-g": ["p5Biometric", ["sensitive", "several"]],
  "5-1-h": ["p5Biometric", ["remote-id", "several"]],
} as const;

type ProhibitedId = keyof typeof PROHIBITED;
export type AppliesTo = "provider" | "deployer";

export type FullRuleId =
  | RuleId
  | ProhibitedId
  | "2-scope"
  | "25-1"
  | "6-2"
  | "6-3"
  | "6-4"
  | `Art${9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 26 | 27}`
  | "49-1"
  | "49-3";

export interface FullRule {
  readonly id: FullRuleId;
  readonly step: LegalTestStep;
  readonly provisionIds: readonly string[];
  readonly appliesTo?: AppliesTo;
}

export interface FullObligation extends ObligationResult<FullRuleId> {
  readonly appliesTo?: AppliesTo;
  /** Distinguishes results that share a verdict but differ in what the duty asks. */
  readonly variant?: string;
}

const ANNEX_III_FROM = "2027-12-02";
const IN_FORCE = "2025-02-02";
const NEW_PROHIBITIONS_FROM = "2026-12-02";

type FullOutcome = Outcome & { readonly variant?: string };

const applies = (reason: string, appliesFrom: string): FullOutcome => ({
  verdict: "applies",
  reason,
  appliesFrom,
  missingFacts: [],
});
const not = (reason: string, extra: Partial<FullOutcome> = {}): FullOutcome => ({
  verdict: "does-not-apply",
  reason,
  missingFacts: [],
  ...extra,
});
const open = (missingFacts: readonly string[], reason?: string): FullOutcome => ({
  verdict: "cannot-tell",
  reason: reason ?? "We can’t tell yet: we need to know more about this tool.",
  missingFacts,
});
const unanswered = (a: Answers, ...ids: string[]) => ids.filter((id) => !answered(a, id));

const changed = (a: Answers) => ["name", "substantial", "purpose"].includes(a.changedTool ?? "");
const providerRole = (a: Answers) => a.role === "provider" || a.role === "both";
const deployerRole = (a: Answers) => a.role === "deployer" || a.role === "both";

type Classification =
  | { readonly kind: "high" | "exempt" | "not" }
  | { readonly kind: "open"; readonly missing: readonly string[]; readonly reason?: string };

/** Art. 6 read for this version's scope: Annex III point 4, then the Art. 6(3) filter. */
function classify(a: Answers): Classification {
  const other = a.otherAnnexIII === "area" || a.otherAnnexIII === "product";
  const outside: Classification = {
    kind: "open",
    missing: [],
    reason:
      "We can’t tell: this version does not assess the other high-risk area or regulated product you named. An expert has to.",
  };
  if (["recruitment", "workforce", "both"].includes(a.hiringUse ?? "")) {
    if (a.profiling === "yes" || a.taskType === "material") return { kind: "high" };
    if (answered(a, "taskType") && a.profiling === "no") {
      return other ? outside : { kind: "exempt" };
    }
    return { kind: "open", missing: unanswered(a, "taskType", "profiling") };
  }
  if (other) return outside;
  if (a.hiringUse === "no" && a.otherAnnexIII === "no") return { kind: "not" };
  return { kind: "open", missing: unanswered(a, "hiringUse", "otherAnnexIII") };
}

const NOT_HIGH_RISK = "The tool is not high-risk on your answers, so this duty does not apply.";
const PROVIDERS_EXCEPTION =
  "Doesn’t apply to you: documenting an exception is the provider’s duty.";

function prohibited(id: ProhibitedId): (a: Answers) => FullOutcome {
  const [factId, hits] = PROHIBITED[id];
  const point = `Article 5(1)(${id.slice(4)})`;
  const from = id === "5-1-ba" || id === "5-1-bb" ? NEW_PROHIBITIONS_FROM : IN_FORCE;
  return (a) => {
    const value = a[factId];
    if ((hits as readonly string[]).includes(value ?? "")) {
      return applies(
        `Your answer points to a practice that ${point} prohibits. Do not place it on the market or use it until a lawyer has checked.`,
        from,
      );
    }
    if (value === "medical-safety") {
      return not(
        `You use it only for medical or safety reasons, which ${point} excepts. Keep evidence of that purpose.`,
      );
    }
    return answered(a, factId)
      ? not(`Your answer does not point to the practice in ${point}.`)
      : open([factId]);
  };
}

function classification(a: Answers): FullOutcome {
  const c = classify(a);
  if (c.kind === "open") return open(c.missing, c.reason);
  if (c.kind === "high") {
    return applies(
      "The tool is high-risk: it is intended for recruitment or worker management (Annex III, point 4).",
      ANNEX_III_FROM,
    );
  }
  return not(
    c.kind === "exempt"
      ? "The tool is in a listed area, but on your answers an Article 6(3) exception takes it out of high-risk."
      : "The tool is not used in a high-risk area this version assesses.",
  );
}

function exception(a: Answers): FullOutcome {
  const c = classify(a);
  if (c.kind === "open") return open(c.missing, c.reason);
  if (c.kind === "exempt") {
    return applies(
      "On your answers the tool only does a limited task and does not profile people, so the Article 6(3) exception may apply. The exception is read narrowly.",
      ANNEX_III_FROM,
    );
  }
  if (c.kind === "not") return not("No exception is needed: the tool is not in a listed area.");
  return not(
    a.profiling === "yes"
      ? "A listed tool that profiles people is always high-risk, so no exception is open."
      : "The tool materially influences decisions about people, so no exception is open.",
  );
}

function roleChange(a: Answers): FullOutcome {
  if (providerRole(a)) {
    return not("You are already its provider, so a change of role does not arise.");
  }
  const c = classify(a);
  if (c.kind === "exempt" || c.kind === "not" || a.changedTool === "no") {
    return not("Nothing you told us makes you the provider of a high-risk system.");
  }
  if (c.kind === "open") return open(c.missing, c.reason);
  if (a.role === "deployer" && changed(a)) {
    return applies(
      "Because you put your name on it, substantially changed it or changed its purpose, you count as its provider and take on the provider’s duties (Article 25(1)).",
      ANNEX_III_FROM,
    );
  }
  return open(unanswered(a, "role", "changedTool"));
}

/** Who carries a high-risk duty, once the tool is classified. */
function duty(a: Answers, side: AppliesTo, text: string): FullOutcome {
  const otherRole = not(
    side === "provider"
      ? "Doesn’t apply to you: this is a duty of the tool’s provider."
      : "Doesn’t apply to you: this is a duty of the business that uses the tool (its deployer).",
    side === "provider" && a.role === "deployer"
      ? {
          vendorQuestion:
            "Your tool is used for decisions about people’s work. How are you preparing to meet the provider duties for high-risk AI systems before 2 December 2027?",
        }
      : {},
  );
  const excluded =
    side === "provider" ? a.role === "deployer" && a.changedTool === "no" : a.role === "provider";
  if (excluded) return otherRole;
  const c = classify(a);
  if (c.kind === "not" || c.kind === "exempt") return not(NOT_HIGH_RISK);
  if (c.kind === "open") return open(c.missing, c.reason);
  const mine = side === "provider" ? providerRole(a) || changed(a) : deployerRole(a);
  if (mine) return applies(text, ANNEX_III_FROM);
  if (!answered(a, "role")) return open(["role"]);
  if (side === "provider" && !answered(a, "changedTool")) return open(["changedTool"]);
  return otherRole;
}

/** Art. 111(2): what a tool already on the market changes, stated rather than decided. */
function transition(a: Answers, side: AppliesTo): { note: string; variant: string } | undefined {
  if (a.onMarketHighRisk !== "yes-unchanged") return undefined;
  const forAuthorities =
    side === "provider" ? a.publicCustomers === "yes" : a.publicSector === "authority";
  return forAuthorities
    ? {
        variant: "public-2030",
        note: " As the tool is meant for public authorities, Article 111(2) requires the necessary steps by 2 August 2030 even if its design does not change.",
      }
    : {
        variant: "transition",
        note: " Under Article 111(2), a high-risk tool already on the market before 2 December 2027 is covered only once its design changes significantly. Have a lawyer confirm whether that is your case.",
      };
}

interface Definition extends FullRule {
  readonly judgement: readonly string[];
  readonly evaluate: (a: Answers) => FullOutcome;
}

type Narrow = (a: Answers, outcome: FullOutcome) => FullOutcome;

const CLASSIFYING = ["taskType", "profiling"];
const DUTY_JUDGEMENT = [...CLASSIFYING, "changedTool", "onMarketHighRisk"];

function dutyRule(
  id: FullRuleId,
  provision: string,
  side: AppliesTo,
  text: string,
  narrow: Narrow = (_, outcome) => outcome,
): Definition {
  return {
    id,
    step: "verdict",
    appliesTo: side,
    provisionIds: [provision, "AIA-Art6-2", "AIA-Art111-2", "AIA-Art113"],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      const outcome = narrow(a, duty(a, side, text));
      const late = outcome.verdict === "applies" ? transition(a, side) : undefined;
      if (!late) return outcome;
      return {
        ...outcome,
        reason: outcome.reason + late.note,
        variant: [outcome.variant, late.variant].filter(Boolean).join("+"),
      };
    },
  };
}

/** Narrows a deployer duty to the bodies the Article names. */
const onlyFor =
  (values: readonly string[], otherwise: string): Narrow =>
  (a, outcome) => {
    if (outcome.verdict === "does-not-apply" || values.includes(a.publicSector ?? "")) {
      return outcome;
    }
    if (answered(a, "publicSector")) return not(otherwise);
    return open([...outcome.missingFacts, "publicSector"]);
  };

const providerDuty = (n: 9 | 11 | 12 | 13 | 14 | 15, text: string) =>
  dutyRule(
    `Art${n}`,
    `AIA-Art${n}`,
    "provider",
    `As its provider, you must ${text} (Article ${n}).`,
  );

const dataDuty = dutyRule(
  "Art10",
  "AIA-Art10",
  "provider",
  "As its provider, you must train, validate and test it on data sets that are governed, relevant, representative and examined for bias (Article 10).",
  (a, outcome) => {
    if (outcome.verdict !== "applies" || a.trainsModels !== "no") return outcome;
    return {
      ...outcome,
      variant: "testing-only",
      reason:
        "As its provider, you must meet the data requirements of Article 10 for your testing data sets; as no model is trained with data, they apply only to testing data (Article 10(6)).",
    };
  },
);

/** A transparency-track rule, reused as it stands: the law is written once. */
function transparencyRule(rule: (typeof RULES)[number]): Definition {
  const side: AppliesTo | undefined =
    rule.id === "Art4"
      ? undefined
      : rule.id === "50-1" || rule.id === "50-2"
        ? "provider"
        : "deployer";
  return {
    ...rule,
    ...(side ? { appliesTo: side } : {}),
    judgement: JUDGEMENT_FACTS[rule.id] ?? [],
    evaluate: (a) => {
      const found = evaluateRules(a).find((o) => o.ruleId === rule.id);
      if (!found) throw new Error(`Rule ${rule.id} produced no result`);
      const { verdict, reason, missingFacts, appliesFrom, currentTextFrom, vendorQuestion } = found;
      return {
        verdict,
        reason,
        missingFacts,
        ...(appliesFrom ? { appliesFrom } : {}),
        ...(currentTextFrom ? { currentTextFrom } : {}),
        ...(vendorQuestion ? { vendorQuestion } : {}),
      };
    },
  };
}

const DEFINITIONS: readonly Definition[] = [
  {
    id: "2-scope",
    step: "start",
    provisionIds: ["AIA-Art2", "AIA-Art3-1", "EC-GAISD-2025"],
    judgement: [],
    evaluate: () =>
      applies(
        "The tool is an AI system with a link to the EU, so the AI Act reaches it.",
        IN_FORCE,
      ),
  },
  ...(Object.keys(PROHIBITED) as ProhibitedId[]).map((id): Definition => ({
    id,
    step: "prohibited",
    provisionIds: [`AIA-Art${id}`, "AIA-Art99", "AIA-Art113", "EC-GPP-2025"],
    judgement: [PROHIBITED[id][0]],
    evaluate: prohibited(id),
  })),
  {
    id: "25-1",
    step: "role",
    provisionIds: ["AIA-Art25", "AIA-Art3-12", "AIA-Art3-23", "AIA-Art6-2"],
    judgement: DUTY_JUDGEMENT,
    evaluate: roleChange,
  },
  {
    id: "6-2",
    step: "high-risk",
    provisionIds: ["AIA-Art6-2", "AIA-AnnexIII-4", "AIA-AnnexIII", "AIA-Art6-1", "EC-GHRD-2026"],
    judgement: CLASSIFYING,
    evaluate: classification,
  },
  {
    id: "6-3",
    step: "exemption",
    provisionIds: ["AIA-Art6-3", "AIA-Art3-52", "EC-GHRD-2026"],
    judgement: CLASSIFYING,
    evaluate: exception,
  },
  ...RULES.map(transparencyRule),
  providerDuty(9, "run a risk management system for the tool over its whole life"),
  dataDuty,
  providerDuty(
    11,
    "draw up technical documentation before it is placed on the market and keep it up to date",
  ),
  providerDuty(12, "build it so that it records events automatically over its lifetime"),
  providerDuty(
    13,
    "make it transparent enough for deployers to use it properly, with instructions for use",
  ),
  providerDuty(14, "design it so that people can oversee it effectively while it is in use"),
  providerDuty(
    15,
    "make it accurate, robust and secure, and state its accuracy in the instructions for use",
  ),
  dutyRule(
    "Art16",
    "AIA-Art16",
    "provider",
    "As its provider, you also carry the duties listed in Article 16, among them a quality management system, keeping documentation and logs, the assessment procedure in Article 43, the declaration and marking in Articles 47 and 48, registration and corrective action.",
  ),
  {
    id: "6-4",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: ["AIA-Art6-4", "AIA-Art49", "AIA-AnnexVIII"],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      if (a.role === "deployer" && a.changedTool === "no") return not(PROVIDERS_EXCEPTION);
      const c = classify(a);
      if (c.kind === "open") return open(c.missing, c.reason);
      if (c.kind !== "exempt") return not("You are not relying on an Article 6(3) exception.");
      if (providerRole(a) || changed(a)) {
        return applies(
          "As its provider, you must document why the tool is not high-risk before it is placed on the market or put into service, and register it in the EU database (Articles 6(4) and 49(2)).",
          ANNEX_III_FROM,
        );
      }
      return a.role === "deployer" ? not(PROVIDERS_EXCEPTION) : open(unanswered(a, "role"));
    },
  },
  dutyRule(
    "49-1",
    "AIA-Art49",
    "provider",
    "As its provider, you must register yourself and the tool in the EU database before it is placed on the market or put into service; Annex VIII lists what to submit (Article 49(1)). Article 49 applies from 2 August 2026 on its face, but it covers systems classified as high-risk, which for this area starts on 2 December 2027.",
  ),
  dutyRule(
    "Art26",
    "AIA-Art26",
    "deployer",
    "As its deployer, you must use it as its instructions say, give trained people oversight, check the input data you control, monitor it, keep its logs for at least six months, tell workers and their representatives before using it at work, and tell people when it is used in decisions about them (Article 26).",
  ),
  dutyRule(
    "Art27",
    "AIA-Art27",
    "deployer",
    "Before first use, you must assess the impact on people’s fundamental rights and notify the result to the market surveillance authority (Article 27).",
    onlyFor(
      ["authority", "public-service"],
      "This assessment is for public bodies and providers of public services when using a tool of this kind.",
    ),
  ),
  dutyRule(
    "49-3",
    "AIA-Art49",
    "deployer",
    "As a public authority, you must register yourself and your use of the tool in the EU database before using it (Article 49(3)).",
    onlyFor(["authority"], "Registering your use is a duty of public authorities only."),
  ),
];

export const FULL_RULES: readonly FullRule[] = DEFINITIONS.map(
  ({ id, step, provisionIds, appliesTo }) => ({
    id,
    step,
    provisionIds,
    ...(appliesTo ? { appliesTo } : {}),
  }),
);

/** Nothing applies to a tool that is not AI or has no EU link; an unknown keeps findings open. */
function inScope(a: Answers, outcome: FullOutcome): FullOutcome {
  if (a.usesAi === "no") return not("The tool is not an AI system, so this does not apply.");
  if (a.euLink === "no") {
    return not("The tool has no link to the EU on your answers, so the AI Act does not reach it.");
  }
  if (outcome.verdict === "does-not-apply" || (a.usesAi === "yes" && a.euLink === "yes")) {
    return outcome;
  }
  return open([...new Set([...unanswered(a, "usesAi", "euLink"), ...outcome.missingFacts])]);
}

export function evaluateFullRules(answers: Answers): FullObligation[] {
  return DEFINITIONS.map((rule) => {
    const outcome = inScope(answers, rule.evaluate(answers));
    return {
      ruleId: rule.id,
      step: rule.step,
      citations: rule.provisionIds,
      ...(rule.appliesTo ? { appliesTo: rule.appliesTo } : {}),
      ...outcome,
      confidence: confidenceFor({
        ...outcome,
        judgement: rule.judgement.some((id) => answered(answers, id)),
        indicator: rule.step === "prohibited",
      }),
    };
  });
}

/** The role shown at the top (D5.2), including a change of role under Art. 25(1). */
export function fullRole(a: Answers): Role | "unknown" {
  const becameProvider = changed(a) && classify(a).kind === "high";
  if (a.role === "deployer") return becameProvider ? "both" : "deployer";
  return a.role === "provider" || a.role === "both" ? a.role : "unknown";
}
