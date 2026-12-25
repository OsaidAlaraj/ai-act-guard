// Question order (T-052, part 3): the next question is the one that settles the most open rules,
// inside the legal test's step order, and the same facts always give the same answer.
import { describe, expect, it } from "vitest";
import { nextFullStep, rankedQuestions, runFull } from "./assessment";
import { FULL_FACTS } from "./facts";
import { evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";
import { randomAnswers } from "./testing";
import { LEGAL_TEST_STEPS } from "../legal-test";

const scenario = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!;

describe("question order: most open rules settled first", () => {
  it("scores a question by the open rules it settles, and holds back one that hangs on another", () => {
    // H7 after the role: changedTool would settle 20 open rules, but whether it is worth asking
    // depends on the hiring and Annex III answers still to come, so it is not pulled ahead of them.
    const facts = scenario("H7").facts as Record<string, string>;
    const answers: Record<string, string> = {};
    for (const id of [
      "usesAi",
      "euLink",
      "scopeExclusion",
      "p5Biometric",
      "p5Manipulation",
      "p5Scoring",
      "p5Sexual",
      "p5Emotion",
      "role",
    ])
      answers[id] = facts[id]!;
    const ranked = rankedQuestions(answers);
    const changed = ranked.find((q) => q.fact.id === "changedTool")!;
    expect(changed.settles.length).toBe(20);
    expect(ranked[0]!.fact.id).not.toBe("changedTool");
    expect(ranked[0]!.settles.length).toBeLessThan(changed.settles.length);
    const open = evaluateFullRules(answers).filter((o) => o.verdict === "cannot-tell").length;
    for (const q of ranked) expect(q.settles.length).toBeLessThanOrEqual(open);
  });

  it("can be falsified: H10 no longer spends a question on hiring once another area is named", () => {
    const run = runFull(scenario("H10").facts);
    expect(run.questionsAsked).not.toContain("hiringUse");
    expect(run.questionsAsked).toContain("otherAnnexIII");
  });

  it("never asks a later legal-test step before an earlier one", () => {
    for (const sample of randomAnswers(60)) {
      const answers: Record<string, string> = {};
      let last = -1;
      for (let step = nextFullStep(answers); step.kind === "question";) {
        const at = LEGAL_TEST_STEPS.indexOf(step.fact.step);
        expect(at).toBeGreaterThanOrEqual(last);
        last = at;
        answers[step.fact.id] = sample[step.fact.id] ?? "unknown";
        step = nextFullStep(answers);
      }
    }
  });

  it("is stable: the same facts give the same questions and the same verdicts, in any answer order", () => {
    for (const s of FULL_SCENARIOS) {
      const a = runFull(s.facts);
      const b = runFull(s.facts);
      expect(b.questionsAsked).toEqual(a.questionsAsked);
      const verdicts = (r: typeof a) => r.result.obligations.map((o) => [o.ruleId, o.verdict]);
      expect(verdicts(b)).toEqual(verdicts(a));
      // The verdicts are those of the rules over the facts asked, whatever order they were asked in.
      const asked = Object.fromEntries(a.questionsAsked.map((id) => [id, (s.facts as never)[id]]));
      const reversed = Object.fromEntries(Object.entries(asked).reverse());
      expect(evaluateFullRules(reversed).map((o) => [o.ruleId, o.verdict])).toEqual(verdicts(a));
    }
  });

  it("asks only facts that exist, once each", () => {
    const ids = new Set(FULL_FACTS.map((f) => f.id));
    for (const s of FULL_SCENARIOS) {
      const { questionsAsked } = runFull(s.facts);
      expect(new Set(questionsAsked).size).toBe(questionsAsked.length);
      for (const id of questionsAsked) expect(ids.has(id)).toBe(true);
    }
  });
});
