import { STEP_STATUS, FACTS, RULES, SCENARIOS, nextStep, runScripted } from "@aag/engine";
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
    for (const scenario of SCENARIOS) {
      expect(play(scenario.facts).asked).toEqual(runScripted(scenario.facts).questionsAsked);
    }
  });

  it("goes entry, questions, check, result", () => {
    expect(view(EMPTY_FLOW).kind).toBe("entry");
    expect(view(start).kind).toBe("question");
    const { flow } = play(SCENARIOS[0]!.facts);
    expect(view(flow).kind).toBe("check");
    expect(view({ ...flow, confirmed: true }).kind).toBe("result");
  });

  it("editing an answer drops it and every later one, and asks it again", () => {
    const { flow } = play(SCENARIOS[0]!.facts);
    const edited = editFrom({ ...flow, confirmed: true }, "role");
    expect(edited.order).toEqual(["usesAi"]);
    expect(Object.keys(edited.answers)).toEqual(["usesAi"]);
    expect(edited.confirmed).toBe(false);
    const current = view(edited);
    expect(current.kind === "question" && current.fact.id).toBe("role");
  });

  it("rejects a value that is not an option", () => {
    expect(() => answer(start, "usesAi", "maybe")).toThrow(/not an option/);
  });

  it("restores a saved flow and resets a tampered or broken one", () => {
    const { flow } = play(SCENARIOS[0]!.facts);
    expect(restore(JSON.stringify(flow))).toEqual(flow);
    for (const bad of [null, "", "{", "[]", '{"answers":{"usesAi":"maybe"},"order":["usesAi"]}']) {
      expect(restore(bad)).toEqual(EMPTY_FLOW);
    }
  });

  it("estimates the remaining questions, reaching zero at the end", () => {
    expect(estimateRemaining(start.answers)).toBeGreaterThan(0);
    expect(estimateRemaining(play(SCENARIOS[0]!.facts).flow.answers)).toBe(0);
  });

  it("marks the current step and never gives a not-assessed step another state", () => {
    const first = nextStep({});
    const states = stepStates({});
    if (first.kind !== "question") throw new Error("expected a question");
    expect(states.find((s) => s.state === "current")?.step).toBe(first.fact.step);
    for (const flowAnswers of [{}, play(SCENARIOS[0]!.facts).flow.answers]) {
      for (const s of stepStates(flowAnswers)) {
        if (["prohibited", "high-risk", "exemption"].includes(s.step)) {
          expect(s.state).toBe("not-assessed");
        }
      }
    }
  });

  it("has a title for every rule, and facts for the card come from the engine", () => {
    for (const rule of RULES) expect(ruleTitle(rule.id)).not.toBe(rule.id);
    expect(FACTS.length).toBeGreaterThan(0);
  });
});

describe("step results", () => {
  it("names the result under a finished step, and nothing under the others", () => {
    const { flow } = play(SCENARIOS[1]!.facts);
    const results = Object.fromEntries(stepStates(flow.answers).map((s) => [s.step, s.result]));
    expect(results).toMatchObject({ start: "Uses AI", role: "Provider", transparency: "2 apply" });
    expect(results.literacy).toBe("Applies");
    expect(results["high-risk"]).toBeUndefined();
    expect(stepStates({}).every((s) => s.result === undefined)).toBe(true);
  });
});

describe("step states", () => {
  it("splits assessed steps into done, current and upcoming; the engine's gaps stay marked", () => {
    const { flow } = play(SCENARIOS[1]!.facts);
    for (const answers of [{}, flow.answers]) {
      for (const { step, state } of stepStates(answers)) {
        expect(state === "not-assessed").toBe(STEP_STATUS[step] === "not-assessed");
      }
    }
    const at = (answers: typeof flow.answers) =>
      Object.fromEntries(stepStates(answers).map((s) => [s.step, s.state]));
    expect(at({})).toMatchObject({ start: "current", role: "upcoming", verdict: "upcoming" });
    expect(at(flow.answers)).toMatchObject({ start: "done", role: "done", verdict: "current" });
  });
});

describe("dial words for finished steps (review findings)", () => {
  const run = (answers: readonly (readonly [string, string])[]) =>
    answers.reduce((flow, [id, value]) => answer(flow, id, value), {
      ...EMPTY_FLOW,
      started: true,
    });
  const word = (flow: ReturnType<typeof run>, step: string) =>
    stepStates(flow.answers).find((s) => s.step === step)?.result;

  it("says a step was not asked rather than not known", () => {
    expect(word(run([["usesAi", "no"]]), "role")).toBe("Not asked");
  });

  it("does not hide a duty that applies behind an open one", () => {
    const flow = run([
      ["usesAi", "yes"],
      ["role", "provider"],
      ["interaction", "public-direct"],
      ["writesOwnText", "unknown"],
    ]);
    expect(word(flow, "transparency")).toBe("1 applies, more open");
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
    expect(finishReading(reading, { status: "ok", hints: bad }).hints).toEqual([]);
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
