// Regression tests for defects found by the pull-request review of T-003.
import { describe, expect, it } from "vitest";
import { reviewAssessment } from "../escalation";
import { compareExtractions } from "../extraction";
import { FULL_FACTS } from "./facts";
import { evaluateFullRules } from "./rules";

const question = (id: string) => FULL_FACTS.find((f) => f.id === id)?.question ?? "";

describe("PR review findings", () => {
  it("asks about the market with the Article 111(2) cut-off date", () => {
    expect(question("onMarketHighRisk")).toContain("before 2 December 2027");
  });

  it("counts people in the EU who are affected as an EU link (Article 2(1)(g))", () => {
    expect(question("euLink")).toContain("affect people in the EU");
  });

  it("explains why the Article 86 date follows the high-risk date", () => {
    const answers = { usesAi: "yes", euLink: "yes", role: "deployer", hiringUse: "recruitment" };
    const found = evaluateFullRules({ ...answers, profiling: "yes", onMarketHighRisk: "no" }).find(
      (f) => f.ruleId === "Art86",
    );
    expect(found?.reason).toContain("starts on 2 December 2027");
  });

  it("keeps the provider escalation when the tool change is unknown", () => {
    const answers = { role: "deployer", changedTool: "unknown", hiringUse: "recruitment" };
    const full = { ...answers, usesAi: "yes", euLink: "yes", profiling: "yes" };
    const review = reviewAssessment(full, evaluateFullRules(full));
    expect(review.fired.map((f) => f.ruleId)).toContain("provider-high-risk");
  });

  it("keeps any fact id a model returns, including __proto__", () => {
    const run = JSON.parse('{"__proto__":"yes"}') as Record<string, string>;
    const { agreed, disagreed } = compareExtractions([run, run, run]);
    expect(Object.keys(agreed)).toEqual(["__proto__"]);
    expect(disagreed).toEqual([]);
  });
});
