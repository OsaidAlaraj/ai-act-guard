// T-003 C3, C5: the escalation rulebook (D13.3, D13.4, D14).
import { describe, expect, it } from "vitest";
import { nextStep } from "./assessment";
import { ESCALATION_RULES, reviewAssessment } from "./escalation";
import { nextFullStep, runFull } from "./full/assessment";
import { FULL_FACTS } from "./full/facts";
import { FULL_RULES, evaluateFullRules } from "./full/rules";
import { FULL_SCENARIOS } from "./full/scenarios";
import { randomAnswers } from "./full/testing";
import { findBannedWording } from "./legal-test";
import { runScripted } from "./runner";

const HIGH_STAKES = ["prohibited", "high-risk", "exemption"];
const CLEAR = FULL_SCENARIOS.find((s) => s.review === "automatic");

describe("high stakes go to a lawyer (DW-4.3, D13.4)", () => {
  it("over the whole rule set: any possibly prohibited or high-risk result", () => {
    const seen = new Set<string>();
    for (const answers of randomAnswers(3000)) {
      const obligations = evaluateFullRules(answers);
      const stakes = obligations.filter(
        (o) => HIGH_STAKES.includes(o.step) && o.verdict !== "does-not-apply",
      );
      for (const o of stakes) seen.add(o.ruleId);
      if (stakes.length === 0) continue;
      expect(reviewAssessment(answers, obligations).level, JSON.stringify(answers)).toBe("lawyer");
    }
    // Witness: every high-stakes rule in the set was exercised.
    const expected = FULL_RULES.filter((r) => HIGH_STAKES.includes(r.step)).map((r) => r.id);
    expect([...seen].sort()).toEqual([...expected].sort());
  });
});

describe("review levels (D13.3, D14)", () => {
  it("lets a clear, low-risk case go out automatically", () => {
    if (!CLEAR) throw new Error("no automatic scenario");
    expect(runFull(CLEAR.facts).result.review).toEqual({
      level: "automatic",
      rulebookVersion: "2",
      fired: [],
      handOver: false,
    });
  });

  const contexts = [
    { context: { expertRequested: true }, rule: "user-asks", level: "lawyer" },
    {
      context: { unresolvedContradictions: ["emotion"] },
      rule: "contradiction",
      level: "compliance-expert",
    },
    {
      context: { customerCannotHelp: true },
      rule: "customer-cannot-help",
      level: "compliance-expert",
    },
  ] as const;

  it.each(contexts)("$rule escalates a clear case to $level", ({ context, rule, level }) => {
    if (!CLEAR) throw new Error("no automatic scenario");
    const { result } = runFull(CLEAR.facts, context);
    expect(result.review.level).toBe(level);
    expect(result.review.fired.map((f) => f.ruleId)).toEqual([rule]);
    expect(result.review.handOver).toBe(rule === "customer-cannot-help");
  });

  it("sends 'I don't know' to a compliance expert, not higher, when stakes are low", () => {
    const { result } = runScripted({
      usesAi: "yes",
      role: "unknown",
      interaction: "public-direct",
      writesOwnText: "selects-only",
      emotionOrBiometric: "no",
      deepfake: "no",
      publicInterestText: "no",
    });
    expect(result.review.level).toBe("compliance-expert");
  });

  it("explains every rule that fired, without banned wording", () => {
    const fired = new Set<string>();
    const context = {
      expertRequested: true,
      customerCannotHelp: true,
      unresolvedContradictions: ["x"],
      disagreements: FULL_FACTS.map((f) => f.id),
    };
    for (const answers of randomAnswers(500)) {
      const review = reviewAssessment(answers, evaluateFullRules(answers), context);
      for (const f of review.fired) {
        fired.add(f.ruleId);
        expect(f.reason.length, f.ruleId).toBeGreaterThan(20);
        expect(findBannedWording(f.reason), f.reason).toEqual([]);
      }
    }
    expect([...fired].sort()).toEqual(ESCALATION_RULES.map((r) => r.id).sort());
  });

  it("both tracks take the same context", () => {
    const asked = { expertRequested: true };
    for (const step of [nextStep({ usesAi: "no" }, asked), nextFullStep({ usesAi: "no" }, asked)]) {
      expect(step.kind === "result" && step.result.review.level).toBe("lawyer");
    }
  });
});

describe("disagreeing readings (J1)", () => {
  const answers = { ...FULL_SCENARIOS.find((s) => s.id === "H1")!.facts, profiling: "unknown" };
  const review = (disagreements: string[], given: Record<string, string> = answers) =>
    reviewAssessment(given, evaluateFullRules(given), { disagreements }).fired.find(
      (f) => f.ruleId === "disagreement",
    );

  it("goes to a lawyer only for a question asked and answered I don't know, and names it", () => {
    expect(review(["profiling"])?.level).toBe("lawyer");
    expect(review(["profiling"])?.reason).toMatch(/different answers about: .+\?/);
    expect(review(["trainsModels"])).toBeUndefined();
    expect(review(["hiringUse"])).toBeUndefined();
    expect(review(["profiling"], { ...answers, profiling: "no" })).toBeUndefined();
    expect(findBannedWording(review(["profiling"])!.reason)).toEqual([]);
  });
});

describe("I don't know that changes nothing (J13)", () => {
  const lowRisk = () => {
    if (!CLEAR) throw new Error("no automatic scenario");
    return CLEAR.facts;
  };
  const fired = (answers: Record<string, string>) =>
    runFull(answers).result.review.fired.map((f) => f.ruleId);

  it("does not escalate an unknown public-body answer for a tool that is not high-risk", () => {
    const answers = {
      ...lowRisk(),
      role: "deployer",
      publicSector: "unknown",
    };
    const run = runFull(answers);
    expect(run.questionsAsked).toContain("publicSector");
    expect(fired(answers)).not.toContain("unclear-answers");
    const help = nextFullStepFor(answers, "publicSector");
    expect(help).toBe("Public bodies should have an expert look at their AI tools.");
  });

  it("still escalates an unknown that decides a rule", () => {
    const rest = Object.fromEntries(
      FULL_FACTS.map((f) => [
        f.id,
        (f.options.find((o) => o.value === "no") ?? f.options[0]!).value,
      ]),
    );
    expect(fired({ ...rest, ...lowRisk(), role: "unknown" })).toContain("unclear-answers");
  });
});

/** The help shown when the flow reaches this question. */
function nextFullStepFor(script: Record<string, string>, factId: string) {
  const answers: Record<string, string> = {};
  for (let next = nextFullStep(answers); next.kind === "question"; next = nextFullStep(answers)) {
    if (next.fact.id === factId) return next.fact.help;
    answers[next.fact.id] = script[next.fact.id]!;
  }
  return undefined;
}
