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

/** What else a prohibition rests on: the conditions of Art. 5(1a), (1b) and the definitions it uses. */
const PROHIBITED_SOURCES: Readonly<Partial<Record<ProhibitedId, readonly string[]>>> = {
  "5-1-ba": ["AIA-Art5-1a", "AIA-Art5-1b"],
  "5-1-bb": ["AIA-Art5-1a"],
  "5-1-g": ["AIA-Art3-40"],
  "5-1-h": ["AIA-Art3-35", "AIA-Art3-41"],
};
export type AppliesTo = "provider" | "deployer" | "importer" | "distributor";

export type FullRuleId =
  | RuleId
  | ProhibitedId
  | "2-scope"
  | "25-1"
  | "25-4"
  | "6-2"
  | "6-3"
  | "6-4"
  | `Art${9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 20 | 22 | 23 | 24 | 26 | 27 | 43 | 53 | 54 | 55 | 60 | 72 | 73 | 86}`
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
const PUBLIC_AUTHORITIES_BY = "2030-08-02";
const PRODUCT_ROUTE_FROM = "2028-08-02";
const GPAI_FROM = "2025-08-02";

/** `cite` adds sources that depend on the answers, such as the one Annex III point in question. */
type FullOutcome = Outcome & { readonly variant?: string; readonly cite?: readonly string[] };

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

type Route = "annex-iii" | "annex-i";
type Classification =
  | {
      readonly kind: "high" | "exempt" | "not";
      /** The first Annex III point, when the tool is in a listed area. */
      readonly point?: string;
      /** Every Annex III point the answers name: a tool can sit in two areas at once. */
      readonly points?: readonly string[];
      readonly route?: Route;
      /** Which list of Annex I the product's law is on, when the tool is on the product route. */
      readonly section?: "a" | "b";
      readonly phrase?: string;
    }
  | {
      readonly kind: "open";
      readonly points?: readonly string[];
      readonly missing: readonly string[];
      readonly reason?: string;
      readonly route?: undefined;
      readonly section?: undefined;
      readonly point?: undefined;
      readonly phrase?: undefined;
    };

/** The Annex III areas other than employment, by the answer that names them. */
const AREAS: Readonly<Record<string, { readonly point: string; readonly phrase: string }>> = {
  "remote-biometric": {
    point: "1",
    phrase: "identifying people at a distance from their biometric data",
  },
  "biometric-categorisation": {
    point: "1",
    phrase: "sorting people by sensitive traits worked out from their biometric data",
  },
  emotion: { point: "1", phrase: "recognising people’s emotions" },
  infrastructure: { point: "2", phrase: "use as a safety part of critical infrastructure" },
  education: { point: "3", phrase: "education and vocational training" },
  "public-benefits": { point: "5", phrase: "deciding on essential public benefits and services" },
  credit: { point: "5", phrase: "judging people’s creditworthiness or credit score" },
  insurance: { point: "5", phrase: "risk assessment and pricing in life and health insurance" },
  emergency: { point: "5", phrase: "emergency calls, dispatch or patient triage" },
  "law-enforcement": { point: "6", phrase: "law enforcement" },
  migration: { point: "7", phrase: "migration, asylum and border control" },
  justice: { point: "8", phrase: "the administration of justice" },
  elections: { point: "8", phrase: "influencing the outcome of elections or referendums" },
};

const EMPLOYMENT = "recruitment or worker management";

/** Art. 6 read for the listed areas of Annex III, and the product route of Art. 6(1). */
/**
 * "Not high-risk" holds only if no answer points to Annex III point 1 (emotion recognition,
 * biometric sorting). Where one does, only a lawyer can place the tool.
 */
function notListed(a: Answers): Classification {
  const points =
    a.emotionOrBiometric === "yes" ||
    a.emotionOrBiometric === "unknown" ||
    a.p5Emotion === "yes" ||
    a.p5Emotion === "medical-safety" ||
    ["sensitive", "remote-id", "several"].includes(a.p5Biometric ?? "");
  if (!points) return { kind: "not" };
  return {
    kind: "open",
    missing: [],
    points: ["1"],
    reason:
      "We can’t tell yet: your answers say the tool may read emotions or sort people by biometric data. Annex III, point 1 lists emotion recognition, and sorting by sensitive or protected traits. A lawyer has to check whether yours is one of these.",
  };
}

function classify(a: Answers): Classification {
  const hiring = ["recruitment", "workforce", "both"].includes(a.hiringUse ?? "");
  const area = a.otherAnnexIII === "area" ? AREAS[a.annexArea ?? ""] : undefined;
  const elsewhere = a.otherAnnexIII === "area" && a.annexArea === "elsewhere";
  const product = a.otherAnnexIII === "product";
  const outside: Classification = {
    kind: "open",
    missing: [],
    reason:
      "We can’t tell: the area or product you named does not fit a point of Annex III or Annex I on your answers. A lawyer has to place it.",
  };
  if (hiring || area) {
    const named = [
      ...(hiring ? [{ point: "4", phrase: EMPLOYMENT }] : []),
      ...(area ? [area] : []),
    ];
    const where = {
      point: named[0]!.point,
      points: named.map((n) => n.point),
      phrase: named.map((n) => n.phrase).join(" and "),
    };
    const route = "annex-iii" as const;
    // "Another area" was answered: which one decides the procedure and who owes what.
    if (hiring && a.otherAnnexIII === "area" && !answered(a, "annexArea")) {
      return { kind: "open", missing: ["annexArea"] };
    }
    if (a.profiling === "yes" || a.taskType === "material")
      return { kind: "high", ...where, route };
    if (answered(a, "taskType") && a.profiling === "no") {
      // Another area or a product the exception was not checked for is a lawyer's to place.
      if (hiring && (elsewhere || product)) return outside;
      const settled = a.otherAnnexIII === "no" || a.otherAnnexIII === "area";
      return settled
        ? { kind: "exempt", ...where, route }
        : { kind: "open", missing: ["otherAnnexIII"] };
    }
    return { kind: "open", missing: unanswered(a, "taskType", "profiling") };
  }
  if (elsewhere) return outside;
  if (a.otherAnnexIII === "area") return { kind: "open", missing: ["annexArea"] };
  if (product) {
    if (a.productRoute === "third-party") {
      const section =
        a.productSection === "a" || a.productSection === "b" ? a.productSection : undefined;
      return { kind: "high", route: "annex-i", ...(section ? { section } : {}) };
    }
    if (a.productRoute === "none") {
      return a.hiringUse === "no"
        ? notListed(a)
        : { kind: "open", missing: unanswered(a, "hiringUse") };
    }
    return { kind: "open", missing: unanswered(a, "productRoute") };
  }
  if (a.hiringUse === "no" && a.otherAnnexIII === "no") return notListed(a);
  return { kind: "open", missing: unanswered(a, "hiringUse", "otherAnnexIII") };
}

const SECTION_B =
  "Because the product’s law is on Section B of Annex I, only Article 6(1), Article 60a and Articles 102 to 112 of the AI Act apply to it (Article 2(2)); Article 60a covers real-world testing of such products; the requirements for the AI part come through that product law.";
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
      return open(
        [factId],
        `We can’t tell yet: ${point} excepts medical or safety uses only, read narrowly (protecting life and health, not general stress or wellbeing monitoring). A lawyer has to check yours.`,
      );
    }
    return answered(a, factId)
      ? not(`Your answer does not point to the practice in ${point}.`)
      : open([factId]);
  };
}

const citePoints = (points: readonly string[] | undefined) =>
  [...new Set(points ?? [])].map((p) => `AIA-AnnexIII-${p}`);
const pointsWord = (points: readonly string[] | undefined) =>
  points && points.length > 1
    ? `points ${points.slice(0, -1).join(", ")} and ${points.at(-1)}`
    : `point ${points?.[0]}`;

function classification(a: Answers): FullOutcome {
  const c = classify(a);
  if (c.kind === "open") {
    // While the answer is open, name the area being weighed.
    const hiring = ["recruitment", "workforce", "both"].includes(a.hiringUse ?? "");
    const area = a.otherAnnexIII === "area" ? AREAS[a.annexArea ?? ""] : undefined;
    const points = [...(c.points ?? []), ...(hiring ? ["4"] : []), ...(area ? [area.point] : [])];
    return { ...open(c.missing, c.reason), ...(points.length ? { cite: citePoints(points) } : {}) };
  }
  if (c.kind === "high" && c.route === "annex-i") {
    return {
      ...applies(
        `The tool is high-risk: it is a safety part of a product, or is itself a product, that must pass an outside safety check before sale under Union product law (Article 6(1), Annex I).${
          c.section === "b" ? ` ${SECTION_B}` : ""
        }`,
        PRODUCT_ROUTE_FROM,
      ),
      cite: ["AIA-AnnexI", "AIA-Art6-1", "AIA-Art2"],
    };
  }
  if (c.kind === "high") {
    return {
      ...applies(
        `The tool is high-risk: it is intended for ${c.phrase} (Annex III, ${pointsWord(c.points)}).`,
        ANNEX_III_FROM,
      ),
      cite: citePoints(c.points),
    };
  }
  return not(
    c.kind === "exempt"
      ? "The tool is in a listed area, but on your answers an Article 6(3) exception may take it out of high-risk, if it also poses no significant risk of harm."
      : "The tool is not in a high-risk area or product route on your answers.",
    c.kind === "exempt" ? { cite: citePoints(c.points) } : {},
  );
}

function exception(a: Answers): FullOutcome {
  const c = classify(a);
  if (c.kind === "open") return open(c.missing, c.reason);
  if (c.kind === "exempt") {
    return applies(
      "On your answers the tool only does a limited task and does not profile people, so the Article 6(3) exception may apply, if the tool also poses no significant risk of harm. The exception is read narrowly.",
      ANNEX_III_FROM,
    );
  }
  if (c.kind === "not") return not("No exception is needed: the tool is not in a listed area.");
  if (c.route === "annex-i") {
    return not(
      "Article 6(3) gives an exception to systems listed in Annex III only, not to the product route.",
    );
  }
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
  if (c.route === "annex-i" && c.section === "b") {
    return not(
      `Article 25 is not among the provisions that apply to Section B products. ${SECTION_B}`,
    );
  }
  if (a.role === "deployer" && changed(a)) {
    return applies(
      "Because you put your name on it, substantially changed it or changed its purpose, you count as its provider and take on the provider’s duties (Article 25(1)).",
      c.route === "annex-i" ? PRODUCT_ROUTE_FROM : ANNEX_III_FROM,
    );
  }
  return open(unanswered(a, "role", "changedTool"));
}

/** Who carries a high-risk duty, once the tool is classified. */
type Text = string | ((a: Answers) => string);

function duty(a: Answers, side: AppliesTo, text: Text): FullOutcome {
  const c = classify(a);
  const otherRole = not(
    side === "provider"
      ? "Doesn’t apply to you: this is a duty of the tool’s provider."
      : "Doesn’t apply to you: this is a duty of the business that uses the tool (its deployer).",
    side === "provider" && a.role === "deployer" && c.kind === "high"
      ? {
          vendorQuestion: `Your tool is high-risk because of ${
            c.route === "annex-i"
              ? "its use as a safety part of a product, or as a product, that needs an outside safety check"
              : c.phrase
          }. How are you preparing to meet the provider duties for high-risk AI systems before ${
            c.route === "annex-i" ? "2 August 2028" : "2 December 2027"
          }?`,
        }
      : {},
  );
  const excluded =
    side === "provider" ? a.role === "deployer" && a.changedTool === "no" : a.role === "provider";
  if (excluded) return otherRole;
  if (c.kind === "not" || c.kind === "exempt") return not(NOT_HIGH_RISK);
  if (c.kind === "open") return open(c.missing, c.reason);
  const mine = side === "provider" ? providerRole(a) || changed(a) : deployerRole(a);
  const words = typeof text === "function" ? text(a) : text;
  if (mine) return applies(words, c.route === "annex-i" ? PRODUCT_ROUTE_FROM : ANNEX_III_FROM);
  if (!answered(a, "role")) return open(["role"]);
  if (side === "provider" && !answered(a, "changedTool")) return open(["changedTool"]);
  return otherRole;
}

const GPAI_JUDGEMENT = ["gpaiModel", "systemicRisk"];

/** A general-purpose model provider's duty (Arts. 53 to 55), apart from the AI-system duties. */
function gpaiDuty(text: string, systemic: boolean): (a: Answers) => FullOutcome {
  return (a) => {
    if (a.role === "deployer") {
      return not(
        "Doesn’t apply to you: this is a duty of the provider of the general-purpose AI model.",
      );
    }
    if (!answered(a, "role")) return open(["role"]);
    if (a.gpaiModel === "no") {
      return not("You do not provide a general-purpose AI model, so this duty does not apply.");
    }
    if (!answered(a, "gpaiModel")) return open(["gpaiModel"]);
    if (systemic && a.systemicRisk === "no") {
      return not(
        "Your model was trained with less computing than the level at which systemic risk is presumed (Article 51(2)). That level only creates a presumption: a model can also be found to have high-impact capabilities by evaluation, and the Commission can name a model as carrying systemic risk (Article 51(1)).",
      );
    }
    if (systemic && !answered(a, "systemicRisk")) return open(["systemicRisk"]);
    return applies(text, GPAI_FROM);
  };
}

/**
 * Duties whose start date is an open legal question. Article 113(c) delays Chapter III Sections 1
 * to 3 only, and these Articles sit elsewhere, so read literally they apply from 2 August 2026.
 * The product keeps its wording (they cover systems classified as high-risk, which starts later)
 * and says a lawyer has to confirm it. Each entry says where the Article sits.
 */
export const DATE_TO_CONFIRM: Readonly<Partial<Record<FullRuleId, string>>> = {
  Art43: "Articles 43, 47 and 48 are in Chapter III, Section 5",
  "49-1": "Article 49 is in Chapter III, Section 5",
  Art72: "Article 72 is in Chapter IX, Section 1",
  Art73: "Article 73 is in Chapter IX, Section 2",
  Art86: "Article 86 is in Chapter IX, Section 4",
};

/** Adds the note to a duty on the list, once it applies. */
function dateOpen(id: FullRuleId, outcome: FullOutcome): FullOutcome {
  const where = DATE_TO_CONFIRM[id];
  if (!where || outcome.verdict !== "applies") return outcome;
  return {
    ...outcome,
    variant: [outcome.variant, "date-open"].filter(Boolean).join("+"),
    reason: `${outcome.reason} A lawyer has to confirm this date: Article 113(c) delays only Chapter III, Sections 1 to 3, and ${where}, so read literally the duty applies from 2 August 2026 (Article 113).`,
  };
}

/** Where a provider duty applies on its face from 2 August 2026 but only for high-risk systems. */
function onFace(a: Answers, article: number): string {
  const from = classify(a).route === "annex-i" ? "2 August 2028" : "2 December 2027";
  return `Article ${article} applies from 2 August 2026 on its face, but it covers systems classified as high-risk, which for this tool starts on ${from}.`;
}

const ON_MARKET =
  "Article 111(2): a high-risk tool already on the market before 2 December 2027 is covered only if its design changes significantly from that date";
const AUTHORITIES =
  "where public authorities are meant to use it, the necessary steps are due by 2 August 2030 in any case";

/** Art. 111(2): a tool already on the market is not covered just because it is high-risk. */
function transition(a: Answers, side: AppliesTo, duty: FullOutcome): FullOutcome {
  const market = a.onMarketHighRisk;
  if (market === "no" || market === "changing") return duty;
  const publicFact = side === "provider" ? "publicCustomers" : "publicSector";
  const forAuthorities =
    side === "provider" ? a.publicCustomers === "yes" : a.publicSector === "authority";
  const open2030 = !answered(a, publicFact);
  const unresolved = (missing: string[], reason: string): FullOutcome => ({
    verdict: "cannot-tell",
    reason: `${duty.reason} ${reason}`,
    missingFacts: [...new Set([...duty.missingFacts, ...missing])],
  });
  if (market !== "yes-unchanged") {
    return unresolved(
      ["onMarketHighRisk"],
      `We can’t tell yet whether this reaches you. ${ON_MARKET}; ${AUTHORITIES}.`,
    );
  }
  if (forAuthorities) {
    return {
      ...duty,
      appliesFrom: PUBLIC_AUTHORITIES_BY,
      variant: [duty.variant, "public-2030"].filter(Boolean).join("+"),
      reason: `${duty.reason} As the tool is meant for public authorities, Article 111(2) requires the necessary steps by 2 August 2030 even if its design does not change.`,
    };
  }
  if (open2030) {
    return unresolved(
      [publicFact],
      `We can’t tell yet whether this reaches you. ${ON_MARKET}; ${AUTHORITIES}. Have a lawyer confirm your case.`,
    );
  }
  return {
    ...unresolved([], `A lawyer has to decide whether the 2027 rule covers you. ${ON_MARKET}.`),
    variant: "lawyer-2027",
  };
}

interface Definition extends FullRule {
  readonly judgement: readonly string[];
  /** `base` is the transparency track's results for the same answers, computed once. */
  readonly evaluate: (a: Answers, base: readonly ObligationResult[]) => FullOutcome;
}

type Narrow = (a: Answers, outcome: FullOutcome) => FullOutcome;

const CLASSIFYING = ["taskType", "profiling"];
const DUTY_JUDGEMENT = [...CLASSIFYING, "changedTool", "onMarketHighRisk"];

/** Several narrowings, one after the other. */
const all =
  (...narrows: Narrow[]): Narrow =>
  (a, outcome) =>
    narrows.reduce((found, narrow) => narrow(a, found), outcome);

/** A duty the law gives only for Annex III systems is not a duty on the product route. */
const annexIIIOnly =
  (article: string): Narrow =>
  (a, outcome) => {
    const c = classify(a);
    return outcome.verdict !== "does-not-apply" && c.kind === "high" && c.route === "annex-i"
      ? not(`${article} covers systems listed in Annex III, not the product route.`)
      : outcome;
  };

/** Some Annex III duties leave out point 2, critical infrastructure. */
const exceptCriticalInfrastructure =
  (article: string): Narrow =>
  (a, outcome) => {
    const c = classify(a);
    return outcome.verdict !== "does-not-apply" &&
      c.kind === "high" &&
      c.points?.every((p) => p === "2")
      ? not(`${article} leaves out systems in Annex III point 2 (critical infrastructure).`)
      : outcome;
  };

/** The Annex III points the procedure depends on are sources of the duty too. */
const citesAreas: Narrow = (a, outcome) =>
  outcome.verdict === "does-not-apply"
    ? outcome
    : { ...outcome, cite: [...(outcome.cite ?? []), ...citePoints(classify(a).points)] };

/** Point 2 systems are left out of the EU database and registered nationally (Art. 49(1), (5)). */
const nationalRegistration: Narrow = (a, outcome) => {
  const c = classify(a);
  if (outcome.verdict === "does-not-apply" || c.kind !== "high") return outcome;
  if (!c.points?.every((p) => p === "2")) return outcome;
  return {
    verdict: "cannot-tell",
    reason:
      "Your tool is in Annex III point 2, so it is not entered in the EU database. Article 49(5) requires it to be registered at national level instead. How that works is set by national rules, so a lawyer has to check it for your country.",
    missingFacts: [],
    variant: "national-registration",
    cite: ["AIA-Art49"],
    ...(outcome.appliesFrom ? { appliesFrom: outcome.appliesFrom } : {}),
  };
};

/** Through the product route the product’s own law shapes every duty: a lawyer has to say how. */
function viaProductLaw(outcome: FullOutcome): FullOutcome {
  return {
    verdict: "cannot-tell",
    reason: `${outcome.reason} Because this comes through the product route, a lawyer has to check how the product’s own safety law and Article 2(2), Article 2(13) and Article 43(3) shape this duty.`,
    missingFacts: [],
    variant: "lawyer-product",
    cite: ["AIA-AnnexI", "AIA-Art6-1", "AIA-Art2"],
    ...(outcome.appliesFrom ? { appliesFrom: outcome.appliesFrom } : {}),
  };
}

function dutyRule(
  id: FullRuleId,
  provision: string,
  side: AppliesTo,
  text: Text,
  narrow: Narrow = (_, outcome) => outcome,
  extra: readonly string[] = [],
): Definition {
  return {
    id,
    step: "verdict",
    appliesTo: side,
    provisionIds: [
      provision,
      ...extra,
      ...(id === "Art16" ? ["AIA-Art22"] : []),
      "AIA-Art6-2",
      "AIA-Art111-2",
      "AIA-Art113",
    ],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      const base = duty(a, side, text);
      if (base.verdict === "applies") {
        const b = classify(a);
        if (b.route === "annex-i" && b.section === "b") {
          return { ...not(`This duty does not reach the tool. ${SECTION_B}`), cite: ["AIA-Art2"] };
        }
      }
      const outcome = dateOpen(id, narrow(a, base));
      if (outcome.verdict !== "applies") return outcome;
      const c = classify(a);
      if (c.route !== "annex-i") return transition(a, side, outcome);
      return c.section === "b"
        ? { ...not(`This duty does not reach the tool. ${SECTION_B}`), cite: ["AIA-Art2"] }
        : viaProductLaw(outcome);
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

/** What the Act gives small and medium-sized businesses and small mid-caps (Art. 3(14a), (14b)). */
const smallBusiness =
  (note: string): Narrow =>
  (a, outcome) =>
    outcome.verdict === "applies" && ["sme", "smc"].includes(a.companySize ?? "")
      ? {
          ...outcome,
          variant: [outcome.variant, "small-business"].filter(Boolean).join("+"),
          reason: `${outcome.reason} ${note}`,
        }
      : outcome;

/** Art. 25(4): a written agreement with whoever supplies parts of the system. */
const needsParts: Narrow = (a, outcome) => {
  if (outcome.verdict === "does-not-apply") return outcome;
  if (a.thirdPartyParts === "no") {
    return not(
      "You build in no AI model, tool, service, component or process from another company, so there is no supplier agreement to make.",
    );
  }
  return answered(a, "thirdPartyParts")
    ? outcome
    : open([...outcome.missingFacts, "thirdPartyParts"]);
};

/** What else each Article 9 to 15 duty rests on, beyond the umbrella of Article 8. */
const PROVIDER_DUTY_SOURCES: Readonly<Record<number, readonly string[]>> = {
  11: ["AIA-Art3-14a", "AIA-Art3-14b", "AIA-AnnexIV"],
  15: ["AIA-Art40", "AIA-Art42"],
};

const providerDuty = (n: 9 | 11 | 12 | 13 | 14 | 15, text: string, narrow?: Narrow) =>
  dutyRule(
    `Art${n}`,
    `AIA-Art${n}`,
    "provider",
    `As its provider, you must ${text} (Article ${n}).`,
    narrow,
    ["AIA-Art8", ...(PROVIDER_DUTY_SOURCES[n] ?? [])],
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
  ["AIA-Art8", "AIA-Art4a", "AIA-Art42"],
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
    evaluate: (_, base) => {
      const found = base.find((o) => o.ruleId === rule.id);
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

/** Arts. 22 and 54 reach only a provider established outside the EU. */
function onlyOutsideEu(a: Answers, outcome: FullOutcome, article: string): FullOutcome {
  if (outcome.verdict !== "applies") return outcome;
  if (a.providerBase === "eu") {
    return not(
      `You are established in the EU, so you need no authorised representative there (${article}).`,
    );
  }
  return a.providerBase === "outside" ? outcome : open([...outcome.missingFacts, "providerBase"]);
}

const ART_22_VENDOR_QUESTION =
  "Is the provider of this tool established in the EU? If not, which authorised representative has it appointed in the EU for this tool (Article 22)?";

/** Replaces the generic provider-duty question with the one this duty needs. */
const askVendor =
  (question: string): Narrow =>
  (_, outcome) =>
    outcome.vendorQuestion ? { ...outcome, vendorQuestion: question } : outcome;

/**
 * Arts. 23 and 24: the duties of the business that brings a high-risk tool in from outside the EU
 * or passes on someone else's. Whoever made the tool, or uses it, is not asked to do this.
 */
function supplyDuty(
  id: "Art23" | "Art24",
  kind: "importer" | "distributor",
  provisionIds: readonly string[],
  text: string,
  vendorQuestion?: string,
): Definition {
  const mine = kind === "importer" ? "bring it into the EU" : "resell or supply it";
  return {
    id,
    step: "verdict",
    appliesTo: kind,
    provisionIds: [...provisionIds, "AIA-Art6-2", "AIA-Art111-2", "AIA-Art113"],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      const c = classify(a);
      if (c.kind === "not" || c.kind === "exempt") return not(NOT_HIGH_RISK);
      if (providerRole(a)) {
        return not(
          `Doesn’t apply to you: you made the tool, so you are its provider, not its ${kind}.`,
        );
      }
      if (c.kind === "open") return open(c.missing, c.reason);
      if (c.route === "annex-i" && c.section === "b") {
        return { ...not(`This duty does not reach the tool. ${SECTION_B}`), cite: ["AIA-Art2"] };
      }
      if (!answered(a, "role")) return open(["role"]);
      const vendor = a.role === "deployer" && vendorQuestion ? { vendorQuestion } : {};
      if (a.supplyRole !== kind) {
        return answered(a, "supplyRole")
          ? not(
              `You do not ${mine} for others, so this duty of the ${kind} does not apply.`,
              vendor,
            )
          : open(["supplyRole"]);
      }
      const duty = applies(text, c.route === "annex-i" ? PRODUCT_ROUTE_FROM : ANNEX_III_FROM);
      // The importer or distributor is a business buying in the tool: what it needs from the provider
      // goes to the report as a question for the vendor.
      const ask = (o: FullOutcome): FullOutcome =>
        vendorQuestion && o.verdict === "applies" ? { ...o, vendorQuestion } : o;
      if (c.route !== "annex-i") return ask(transition(a, "provider", duty));
      return c.section === "b"
        ? { ...not(`This duty does not reach the tool. ${SECTION_B}`), cite: ["AIA-Art2"] }
        : ask(viaProductLaw(duty));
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
    provisionIds: [
      `AIA-Art${id}`,
      ...(PROHIBITED_SOURCES[id] ?? []),
      "AIA-Art99",
      "AIA-Art113",
      "EC-GPP-2025",
    ],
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
    provisionIds: [
      "AIA-Art6-2",
      "AIA-AnnexIII",
      "AIA-Art6-1",
      "AIA-Art6-1a-1c",
      "AIA-Art3-14",
      "AIA-AnnexI",
      "AIA-Art95",
      "EC-GHRD-2026",
    ],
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
    smallBusiness(
      "As a small or medium-sized business, including a start-up, or a small mid-cap company, you may give the elements of Annex IV in a simplified manner, using the Commission’s simplified form (Article 11(1)).",
    ),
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
    "As its provider, you also carry the duties listed in Article 16, among them a quality management system, keeping documentation and logs, the assessment procedure in Article 43, the declaration and marking in Articles 47 and 48, registration and corrective action. If you are established outside the EU, you must also appoint an authorised representative in the EU before the tool is made available (Article 22).",
  ),
  dutyRule(
    "Art17",
    "AIA-Art17",
    "provider",
    "As its provider, you must put a quality management system in place, written down as policies, procedures and instructions. It covers at least how you stay within the law, design and test the tool, manage its data and risks, monitor it after sale, report incidents, keep records and who is accountable; how heavy it is should fit the size of your organisation, in particular for a small business or start-up (Article 17).",
    smallBusiness(
      "As a small or medium-sized business, including a start-up, or a small mid-cap company, how heavy your system must be is proportionate to your size; the rigour and level of protection the law asks for stay the same (Article 17(2)). A small or medium-sized business with no partner or linked enterprises may also meet certain elements of it in a simplified way (Article 63(1)).",
    ),
    ["AIA-Art63", "AIA-Art62"],
  ),
  dutyRule(
    "25-4",
    "AIA-Art25",
    "provider",
    "As its provider, you and each company that supplies an AI model, tool, service, component or process built into the tool must agree in writing what information, technical access and other help you need to meet your duties. This does not apply to a free and open-source tool, service, process or component made public by a third party, unless it is a general-purpose AI model (Article 25(4)).",
    needsParts,
    ["AIA-Art3-3"],
  ),
  dutyRule(
    "Art18",
    "AIA-Art18",
    "provider",
    "As its provider, you must keep the technical documentation, the quality system papers, any decisions of an outside assessment body and the EU declaration for 10 years after the tool is placed on the market, and keep the logs the tool generates, as far as they are under your control, for a period that fits its purpose and at least six months (Articles 18 and 19).",
    undefined,
    ["AIA-Art19"],
  ),
  dutyRule(
    "Art20",
    "AIA-Art20",
    "provider",
    "As its provider, if you have reason to think the tool does not meet the requirements, you must act at once: correct it, withdraw it, disable it or recall it, and tell distributors and deployers. If it presents a risk, you must investigate and tell the market surveillance authorities. When an authority asks, you must give it the information, documents and logs it needs, in a language it can easily understand (Articles 20 and 21).",
    undefined,
    ["AIA-Art21", "AIA-Art79", "AIA-Art82", "AIA-Art74-12", "AIA-Art74-13"],
  ),
  dutyRule(
    "Art43",
    "AIA-Art43",
    "provider",
    (a) => {
      const c = classify(a);
      const how =
        c.route === "annex-i"
          ? "The procedure is the one your product law requires, and it must also cover the requirements of this law."
          : c.points?.includes("1")
            ? "For biometric systems (Annex III point 1) you may choose internal control or a procedure with an outside body when you have applied harmonised standards or common specifications; you must use the outside body when they do not exist, you did not apply them in full, or a standard was published with a restriction. Where the tool is meant for law enforcement, immigration or asylum authorities or EU institutions, the market surveillance authority acts as that outside body (Article 43(1))."
            : "For your area (Annex III points 2 to 8) the procedure is internal control, with no outside body (Article 43(2)).";
      return `As its provider, before the tool is placed on the market or put into service you must put it through the assessment procedure in Article 43, draw up the EU declaration that it meets the requirements, and mark it as Article 48 requires (Articles 43, 47 and 48). ${how} A new procedure is needed after a substantial modification. ${onFace(a, 43)}`;
    },
    citesAreas,
    ["AIA-Art47", "AIA-Art48", "AIA-Art40", "AIA-Art41", "AIA-Art83", "AIA-AnnexV", "AIA-AnnexVI"],
  ),
  dutyRule(
    "Art72",
    "AIA-Art72",
    "provider",
    (a) =>
      `As its provider, you must set up and document a post-market monitoring system, proportionate to the tool and its risks, that collects and analyses data on how the tool performs over its life. It rests on a monitoring plan that is part of the technical documentation (Article 72). ${onFace(a, 72)}`,
  ),
  dutyRule(
    "Art73",
    "AIA-Art73",
    "provider",
    (a) =>
      `As its provider, you must report any serious incident to the market surveillance authority of the country where it happened: immediately after you establish, or reasonably suspect, a link with the tool and at the latest 15 days after you or, where applicable, the deployer become aware; within two days for a widespread infringement or a serious incident of the kind in Article 3(49), point (b); within 10 days if a person died. Then you must investigate and take corrective action without delay (Article 73). ${onFace(a, 73)}`,
  ),
  {
    id: "Art53",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: [
      "AIA-Art53",
      "AIA-Art54",
      "AIA-Art3-63",
      "AIA-Art3-66",
      "AIA-Art3-68",
      "AIA-Art56",
      "AIA-Art91",
      "AIA-Art92",
      "AIA-Art93",
      "AIA-AnnexXI",
      "AIA-AnnexXII",
      "AIA-Art111-3",
      "AIA-Art113",
      "EC-GGPAI-2025",
    ],
    judgement: GPAI_JUDGEMENT,
    evaluate: gpaiDuty(
      "As the provider of a general-purpose AI model, you must keep technical documentation of the model up to date, give the businesses that build on it the information they need for their own duties, have a policy to respect EU copyright law including rights holders’ opt-outs, and publish a sufficiently detailed summary of the content used for training, using the AI Office’s template (Article 53). Models released under a free and open-source licence that lets people access, use, change and share the model, with its parameters including the weights, its architecture and its usage information made publicly available, are exempt from the first two, unless they carry systemic risk (Article 53(2)). These duties have applied since 2 August 2025; the Commission can enforce them, with fines, from 2 August 2026; a model placed on the market before 2 August 2025 has until 2 August 2027 (Article 111(3)).",
      false,
    ),
  },
  {
    id: "Art55",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: [
      "AIA-Art55",
      "AIA-Art51",
      "AIA-Art52",
      "AIA-Art3-65",
      "AIA-Art3-64",
      "AIA-Art56",
      "AIA-Art91",
      "AIA-Art92",
      "AIA-Art93",
      "AIA-AnnexXIII",
      "AIA-Art101",
      "EC-GGPAI-2025",
    ],
    judgement: GPAI_JUDGEMENT,
    evaluate: gpaiDuty(
      "As the provider of a general-purpose AI model with systemic risk, you must also evaluate the model with standardised protocols, including adversarial testing, assess and reduce systemic risks at Union level, track and report serious incidents and corrective measures to the AI Office without undue delay, and keep the model and its infrastructure adequately secure (Article 55). You must notify the Commission within two weeks once the model passes the systemic-risk level (Article 52(1)).",
      true,
    ),
  },
  {
    id: "6-4",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: ["AIA-Art6-4", "AIA-Art49", "AIA-AnnexVIII", "AIA-Art80"],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      if (a.role === "deployer" && a.changedTool === "no") return not(PROVIDERS_EXCEPTION);
      const c = classify(a);
      if (c.kind === "open") return open(c.missing, c.reason);
      if (c.kind !== "exempt") return not("You are not relying on an Article 6(3) exception.");
      if (providerRole(a)) {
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
    (a) =>
      `As its provider, you must register yourself and the tool in the EU database before it is placed on the market or put into service; Annex VIII lists what to submit (Article 49(1)).${
        classify(a).points?.some((p) => ["1", "6", "7"].includes(p))
          ? " For your area the entry goes in a secure, non-public section of the database and holds only part of that information (Article 49(4))."
          : ""
      } Article 49 applies from 2 August 2026 on its face, but it covers systems classified as high-risk, which for this area starts on 2 December 2027.`,
    all(annexIIIOnly("Article 49(1)"), nationalRegistration),
  ),
  dutyRule(
    "Art26",
    "AIA-Art26",
    "deployer",
    "As its deployer, you must use it as its instructions say, give trained people oversight, check the input data you control, monitor it, keep the logs under your control for at least six months, if you are the employer tell workers and their representatives before using it at work, and tell people when it is used in decisions about them. If it may present a risk, tell the provider or distributor and the authority and stop using it; report any serious incident (Article 26).",
    undefined,
    ["AIA-Art3-4"],
  ),
  dutyRule(
    "Art86",
    "AIA-Art86",
    "deployer",
    "As its deployer, when a decision based on its output has legal or similarly significant effects on someone, you must be able to explain to them on request the role of the tool and the main elements of the decision (Article 86). The people affected can also lodge a complaint with the market surveillance authority (Article 85). Article 86 applies from 2 August 2026 on its face, but it covers high-risk systems, which for this area starts on 2 December 2027.",
    all(annexIIIOnly("Article 86"), exceptCriticalInfrastructure("Article 86")),
    ["AIA-Art85"],
  ),
  dutyRule(
    "Art27",
    "AIA-Art27",
    "deployer",
    "Before first use, you must assess the impact on people’s fundamental rights and notify the result to the market surveillance authority (Article 27).",
    all(annexIIIOnly("Article 27"), exceptCriticalInfrastructure("Article 27"), (a, outcome) => {
      // Credit and life or health insurance tools need the assessment whoever uses them (Art. 27(1)).
      if (outcome.verdict === "does-not-apply") return outcome;
      const named =
        a.otherAnnexIII === "area" && ["credit", "insurance"].includes(a.annexArea ?? "");
      return named
        ? outcome
        : onlyFor(
            ["authority", "public-service"],
            "This assessment is for public bodies and providers of public services when using a tool of this kind.",
          )(a, outcome);
    }),
  ),
  dutyRule(
    "49-3",
    "AIA-Art49",
    "deployer",
    "As a public authority, you must register yourself and your use of the tool in the EU database before using it (Article 49(3)).",
    all(
      annexIIIOnly("Article 49(3)"),
      exceptCriticalInfrastructure("Article 49(3)"),
      onlyFor(["authority"], "Registering your use is a duty of public authorities only."),
    ),
  ),
  dutyRule(
    "Art22",
    "AIA-Art22",
    "provider",
    "As its provider established outside the EU, you must appoint, by written mandate, an authorised representative established in the EU before the tool is made available on the EU market. The representative checks that the written declaration the Act requires and the technical documentation have been drawn up, keeps them and your contact details for 10 years, gives authorities what they ask for, cooperates with them and, where needed, registers the tool in the EU database (Article 22).",
    (a, outcome) => askVendor(ART_22_VENDOR_QUESTION)(a, onlyOutsideEu(a, outcome, "Article 22")),
    ["AIA-Art3-5"],
  ),
  supplyDuty(
    "Art23",
    "importer",
    ["AIA-Art23", "AIA-Art3-6", "AIA-Art3-9", "AIA-Art3-10"],
    "As the importer of a high-risk tool made outside the EU, before you place it on the market you must check that its provider has carried out the assessment procedure in Article 43, drawn up the technical documentation, applied the marking the Act requires and supplied the written declaration the Act requires and the instructions for use, and has appointed an authorised representative. If you have good reason to think it does not meet the Act, or is falsified, do not place it on the market until it does, and tell the provider, the representative and the market surveillance authority if it presents a risk. Put your name and contact address on the tool, its packaging or its papers; keep the instructions for use, the written declaration and any certificate for 10 years; give authorities the information and documents they ask for, in a language they understand, and cooperate with them (Article 23).",
    "Which business placed this tool on the EU market, and does it come with the written declaration the Act requires, the marking the Act requires and the instructions for use (Article 23)?",
  ),
  supplyDuty(
    "Art24",
    "distributor",
    ["AIA-Art24", "AIA-Art3-7", "AIA-Art3-10"],
    "As a distributor of a high-risk tool, before you make it available you must check that it carries the marking the Act requires, comes with a copy of the written declaration and the instructions for use, that its provider and importer have put their names and addresses on it, and that the provider has a quality management system in place (Article 16(c)). If you have reason to think it does not meet the requirements, do not make it available until it does, and tell the provider or importer if it presents a risk. Keep storage and transport so that they do not harm it. If a tool you already supplied does not meet the requirements, take the corrective action, withdraw or recall it, or make sure the provider or importer does, and tell the provider or importer and the authorities at once if it presents a risk. Give authorities the information they ask for and cooperate with them (Article 24).",
    "Which business supplied this tool to you, and does it come with the marking the Act requires, the written declaration the Act requires, the instructions for use, and the names and addresses of its provider and importer (Article 24)?",
  ),
  {
    id: "Art54",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: [
      "AIA-Art54",
      "AIA-Art3-5",
      "AIA-Art3-63",
      "AIA-Art111-3",
      "AIA-Art113",
      "EC-GGPAI-2025",
    ],
    judgement: GPAI_JUDGEMENT,
    evaluate: (a) => {
      const found = onlyOutsideEu(
        a,
        gpaiDuty(
          "As the provider of a general-purpose AI model established outside the EU, you must appoint, by written mandate, an authorised representative established in the EU before you place the model on the EU market. The representative checks that your technical documentation exists and that your duties under Articles 53 and 55 are met, keeps the documentation and your contact details for 10 years, gives the AI Office what it asks for and cooperates with it. Models released under a free and open-source licence of the kind described in Article 53(2) are exempt from this duty unless they carry systemic risk (Article 54). A model placed on the market before 2 August 2025 has until 2 August 2027 (Article 111(3)).",
          false,
        )(a),
        "Article 54",
      );
      // Art. 54(6): a free and open-source model is exempt only if its weights, architecture and
      // usage information are public, which no answer here shows.
      return found.verdict === "applies" && a.scopeExclusion === "opensource"
        ? open(
            ["scopeExclusion"],
            "We can’t tell yet: a model released under a free and open-source licence is exempt from this duty only if its parameters, architecture and usage information are made public and it carries no systemic risk (Article 54(6)).",
          )
        : found;
    },
  },
  {
    id: "Art60",
    step: "verdict",
    appliesTo: "provider",
    provisionIds: [
      "AIA-Art60",
      "AIA-Art61",
      "AIA-Art57",
      "AIA-Art62",
      "AIA-AnnexIX",
      "AIA-Art2",
      "AIA-Art6-2",
      "AIA-Art113",
    ],
    judgement: DUTY_JUDGEMENT,
    evaluate: (a) => {
      if (a.role === "deployer" && a.changedTool === "no") {
        return not(
          "Doesn’t apply to you: testing a tool in real-world conditions before it is sold is the duty of its provider or prospective provider.",
        );
      }
      const c = classify(a);
      if (c.kind === "not" || c.kind === "exempt") return not(NOT_HIGH_RISK);
      if (c.kind === "open") return open(c.missing, c.reason);
      if (c.route === "annex-i" && c.section === "b") {
        return { ...not(`Article 60 does not reach the tool. ${SECTION_B}`), cite: ["AIA-Art2"] };
      }
      if (c.route === "annex-i" && !c.section) return open(["productSection"]);
      if (!providerRole(a) && !changed(a)) {
        if (!answered(a, "role")) return open(["role"]);
        return answered(a, "changedTool")
          ? not("Doesn’t apply to you: this is a duty of the tool’s provider.")
          : open(["changedTool"]);
      }
      if (a.realWorldTest === "no") {
        return not(
          "You do not test the tool in real-world conditions before it is placed on the market, so Article 60 does not apply.",
        );
      }
      if (a.realWorldTest !== "yes") return open(["realWorldTest"]);
      return applies(
        "As its provider, you may test the tool in real-world conditions before it is placed on the market only under a testing plan that the market surveillance authority of the country where the test happens has agreed to (or, where national law provides for tacit approval, is taken to have agreed to after 30 days of silence), and after registering the test with a Union-wide identification number in the EU database (law-enforcement, migration and border-control tests are registered in its secure non-public section, and critical-infrastructure tests as Article 49(5) provides). Where national law has no tacit approval, the test stays subject to an authorisation, and a provider outside the EU needs a legal representative in the Union. The people tested must give informed, documented consent first (Article 61), vulnerable people must be protected, a qualified person must oversee the test, and the tool’s outputs must be reversible. It may last six months, extended once by six; you must report serious incidents, tell the authority when it stops and its outcome, and stay liable for any damage (Articles 60 and 61). A regulatory sandbox is the alternative route; small and medium-sized businesses get priority access to it (Articles 57 and 62).",
        "2026-08-02",
      );
    },
  },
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
const LEFT_OUT: Readonly<Record<string, string>> = {
  military:
    "Article 2(3): the Act does not apply to AI systems used exclusively for military, defence or national security purposes.",
  research:
    "Article 2(6): the Act does not apply to AI systems or models, including their output, specifically developed and put into service for the sole purpose of scientific research and development.",
  prerelease:
    "Article 2(8): the Act does not apply to research, testing or development of an AI system before it is placed on the market or put into service. Testing in real-world conditions is not covered by that exclusion.",
};

/** A reason a tool is left out of the Act, by the answer that claims it. */
function leftOut(a: Answers, ruleId: FullRuleId): string | undefined {
  const claim = a.scopeExclusion ?? "";
  if (claim in LEFT_OUT) return LEFT_OUT[claim];
  // A private person using a tool, not its maker (Art. 2(10)).
  if (claim === "personal" && a.role === "deployer") {
    return "Article 2(10): the Act does not apply to the obligations of deployers who are natural persons using AI systems in the course of a purely personal non-professional activity.";
  }
  // Free and open-source tools keep Articles 5 and 50 and their high-risk duties (Art. 2(12)).
  if (claim === "opensource" && ruleId === "Art4") {
    return "Article 2(12): the Act does not apply to AI systems released under free and open-source licences, unless they are placed on the market or put into service as high-risk systems or fall under Article 5 or 50. The tool’s other duties stay as shown.";
  }
  return undefined;
}

function inScope(a: Answers, outcome: FullOutcome, ruleId: FullRuleId): FullOutcome {
  if (a.usesAi === "no") return not("The tool is not an AI system, so this does not apply.");
  if (a.euLink === "no") {
    return not("The tool has no link to the EU on your answers, so the AI Act does not reach it.");
  }
  const excluded = leftOut(a, ruleId);
  if (excluded) return not(excluded, { cite: ["AIA-Art2"] });
  if (outcome.verdict === "does-not-apply" || (a.usesAi === "yes" && a.euLink === "yes")) {
    return outcome;
  }
  return open([...new Set([...unanswered(a, "usesAi", "euLink"), ...outcome.missingFacts])]);
}

export function evaluateFullRules(answers: Answers): FullObligation[] {
  const base = evaluateRules(answers);
  return DEFINITIONS.map((rule) => {
    const { cite = [], ...found } = inScope(answers, rule.evaluate(answers, base), rule.id);
    // A question already answered is never listed as missing, even where the finding stays open.
    const outcome = {
      ...found,
      missingFacts: found.missingFacts.filter((id) => !answered(answers, id)),
    };
    return {
      ruleId: rule.id,
      step: rule.step,
      citations: [...rule.provisionIds, ...cite],
      ...(rule.appliesTo ? { appliesTo: rule.appliesTo } : {}),
      ...outcome,
      confidence: confidenceFor({
        ...outcome,
        judgement: answers.usesAi === "no" || rule.judgement.some((id) => answered(answers, id)),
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
