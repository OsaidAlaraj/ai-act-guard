// T-003 C3, C5: the escalation rulebook (D13.3, D13.4, D14).
import { describe, expect, it } from "vitest";
import { nextStep } from "./assessment";
import { ESCALATION_RULES, reviewAssessment } from "./escalation";
import { nextFullStep, runFull } from "./full/assessment";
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
    for (const answers of randomAnswers(30000)) {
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
      rulebookVersion: "1",
      fired: [],
      handOver: false,
    });
  });

  const contexts = [
    { context: { expertRequested: true }, rule: "user-asks", level: "lawyer" },
    { context: { disagreements: ["hiringUse"] }, rule: "disagreement", level: "lawyer" },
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
      disagreements: ["y"],
    };
    for (const answers of randomAnswers(2000)) {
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
