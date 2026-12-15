import { FULL_FACTS, FULL_RULES, FULL_SCENARIOS, nextFullStep, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import {
  EMPTY_FLOW,
  answer,
  editFrom,
  estimateRemaining,
  finishReading,
  restore,
  ruleTitle,
  stepStates,
  view,
  type Flow,
} from "./flow";

const scenario = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!;
/** A deployer of an ordinary chatbot, and a provider of a candidate ranker. */
const H7 = scenario("H7");
const H2 = scenario("H2");

const start: Flow = { ...EMPTY_FLOW, started: true, company: "Northstar", tool: "Assistant" };

function play(facts: Readonly<Record<string, string>>): { flow: Flow; asked: string[] } {
  let flow = start;
  const asked: string[] = [];
  for (;;) {
    const current = view(flow);
    if (current.kind !== "question") return { flow, asked };
    const value = facts[current.fact.id];
    if (value === undefined) throw new Error(`unscripted ${current.fact.id}`);
    asked.push(current.fact.id);
    flow = answer(flow, current.fact.id, value);
  }
}

describe("question flow", () => {
  it("asks what the engine's scripted runner asks, in every scenario", () => {
    for (const scenario of FULL_SCENARIOS) {
      expect(play(scenario.facts).asked).toEqual(runFull(scenario.facts).questionsAsked);
    }
  });

  it("goes entry, questions, check, result", () => {
    expect(view(EMPTY_FLOW).kind).toBe("entry");
    expect(view(start).kind).toBe("question");
    const { flow } = play(H7.facts);
    expect(view(flow).kind).toBe("check");
    expect(view({ ...flow, confirmed: true }).kind).toBe("result");
  });

  it("editing an answer drops it and every later one, and asks it again", () => {
    const { flow } = play(H7.facts);
    const edited = editFrom({ ...flow, confirmed: true }, "role");
    const before = flow.order.slice(0, flow.order.indexOf("role"));
    expect(edited.order).toEqual(before);
    expect(Object.keys(edited.answers)).toEqual(before);
    expect(edited.confirmed).toBe(false);
    const current = view(edited);
    expect(current.kind === "question" && current.fact.id).toBe("role");
  });

  it("rejects a value that is not an option", () => {
    expect(() => answer(start, "usesAi", "maybe")).toThrow(/not an option/);
  });

  it("restores a saved flow and resets a tampered or broken one", () => {
    const { flow } = play(H7.facts);
    expect(restore(JSON.stringify(flow))).toEqual(flow);
    for (const bad of [null, "", "{", "[]", '{"answers":{"usesAi":"maybe"},"order":["usesAi"]}']) {
      expect(restore(bad)).toEqual(EMPTY_FLOW);
    }
  });

  it("estimates the remaining questions, reaching zero at the end", () => {
    expect(estimateRemaining(start.answers)).toBeGreaterThan(0);
    expect(estimateRemaining(play(H7.facts).flow.answers)).toBe(0);
  });

  it("marks the step of the next question as current", () => {
    const first = nextFullStep({});
    if (first.kind !== "question") throw new Error("expected a question");
    expect(stepStates({}).find((s) => s.state === "current")?.step).toBe(first.fact.step);
  });

  it("has a title for every rule, and facts for the card come from the engine", () => {
    for (const rule of FULL_RULES) expect(ruleTitle(rule.id), rule.id).toBeTruthy();
    for (const rule of FULL_RULES) expect(ruleTitle(rule.id), rule.id).not.toBe(rule.id);
    expect(FULL_FACTS.length).toBeGreaterThan(0);
  });
});

describe("step results", () => {
  it("names the result under a finished step, and nothing under the others", () => {
    const { flow } = play(H2.facts);
    const results = Object.fromEntries(stepStates(flow.answers).map((s) => [s.step, s.result]));
    expect(results).toMatchObject({
      start: "In scope",
      prohibited: "Does not apply",
      role: "Provider",
      "high-risk": "High-risk",
    });
    expect(results.verdict).toBeUndefined();
    expect(stepStates({}).every((s) => s.result === undefined)).toBe(true);
  });
});

describe("step states", () => {
  it("splits steps into done, current and upcoming", () => {
    const at = (answers: Flow["answers"]) =>
      Object.fromEntries(stepStates(answers).map((s) => [s.step, s.state]));
    expect(at({})).toMatchObject({ start: "current", role: "upcoming", verdict: "upcoming" });
    expect(at(play(H2.facts).flow.answers)).toMatchObject({
      start: "done",
      role: "done",
      verdict: "current",
    });
  });
});

describe("review context", () => {
  it("escalates a suggestion the answers contradict, and a reading that disagreed", () => {
    const fired = (extra: Partial<Flow>) => {
      const current = view({ ...play(H7.facts).flow, ...extra });
      if (current.kind !== "check") throw new Error("expected the check screen");
      return current.result.review.fired.map((r) => r.ruleId);
    };
    const contradicted = [{ factId: "usesAi", value: "no", quote: "fixed rules only" }];
    expect(fired({})).toEqual([]);
    expect(fired({ hints: contradicted }).length).toBeGreaterThan(0);
    expect(fired({ disagreed: ["usesAi"] })).toContain("disagreement");
  });
});

describe("dial words for finished steps (review findings)", () => {
  const word = (answers: Flow["answers"], step: string) =>
    stepStates(answers).find((s) => s.step === step)?.result;

  it("says a step was not asked rather than not known", () => {
    expect(word({ usesAi: "no" }, "role")).toBe("Not asked");
  });

  it("does not hide a duty that applies behind an open one", () => {
    const { answers } = play({
      ...H2.facts,
      interaction: "public-direct",
      writesOwnText: "unknown",
    }).flow;
    expect(word(answers, "transparency")).toBe("1 applies, more open");
  });
});

describe("suggestions from a page", () => {
  const hint = { factId: "usesAi", value: "yes", quote: "an AI assistant" };
  const reading: Flow = { ...start, reading: true, link: "https://northstar.example/" };

  it("are never answers", () => {
    const flow = finishReading(reading, { status: "ok", hints: [hint] });
    expect(flow.answers).toEqual({});
    expect(view(flow)).toMatchObject({ kind: "question", fact: { id: "usesAi" } });
  });

  it("drop anything that is not a real option", () => {
    const bad = [{ ...hint, value: "maybe" }, { ...hint, factId: "nope" }, null];
    const mixed = [hint, ...bad, { ...hint, factId: "role", value: "deployer" }];
    expect(finishReading(reading, { status: "ok", hints: mixed }).hints).toEqual([hint]);
  });

  it.each([undefined, {}, { status: "unreadable" }, { status: "ok", hints: "x" }])(
    "leave the questions open with a note when the reply is %j",
    (reply) => {
      const flow = finishReading(reading, reply);
      expect(flow).toMatchObject({ reading: false, hints: [] });
      expect(flow.note).not.toBe("");
    },
  );

  it("survive a reload, without restarting the reading", () => {
    const saved = JSON.stringify({ ...reading, hints: [hint] });
    expect(restore(saved)).toMatchObject({ hints: [hint], reading: false });
  });
});
