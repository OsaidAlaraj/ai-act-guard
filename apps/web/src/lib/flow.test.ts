import { FULL_FACTS, FULL_RULES, FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import {
  EMPTY_FLOW,
  answer,
  edit,
  goBack,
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
  }, 60_000);

  it("goes entry, questions, check, result", () => {
    expect(view(EMPTY_FLOW).kind).toBe("entry");
    expect(view(start).kind).toBe("question");
    const { flow } = play(H7.facts);
    expect(view(flow).kind).toBe("check");
    expect(view({ ...flow, confirmed: true }).kind).toBe("result");
  });

  it("changing one answer keeps the others and asks only what is new", () => {
    const { flow } = play(H7.facts);
    const edited = edit({ ...flow, confirmed: true }, "role");
    expect(view(edited)).toMatchObject({ kind: "question", fact: { id: "role" } });
    expect(edited.answers).toEqual(flow.answers);

    const same = answer(edited, "role", flow.answers.role!);
    expect(view(same).kind).toBe("check");

    // As a provider too there are new questions; the answers already given are not asked again.
    let changed = answer(edited, "role", "both");
    const asked: string[] = [];
    for (let now = view(changed); now.kind === "question"; now = view(changed)) {
      asked.push(now.fact.id);
      changed = answer(changed, now.fact.id, H2.facts[now.fact.id] ?? now.fact.options[0]!.value);
    }
    expect(asked.length).toBeGreaterThan(0);
    for (const id of asked) expect(flow.order).not.toContain(id);
    expect(view(changed).kind).toBe("check");
  });

  it("goes back without losing anything, and walks forward through the later answers", () => {
    const { flow } = play(H7.facts);
    let back = goBack(goBack(flow));
    const now = view(back);
    expect(now).toMatchObject({ kind: "question", fact: { id: flow.order.at(-2) } });
    expect(back.answers).toEqual(flow.answers);
    back = answer(back, flow.order.at(-2)!, flow.answers[flow.order.at(-2)!]!);
    expect(view(back)).toMatchObject({ kind: "question", fact: { id: flow.order.at(-1) } });
  });

  it("goes back from the first question to a start page that is still filled in", () => {
    const home = goBack(start);
    expect(view(home).kind).toBe("entry");
    expect(home).toMatchObject({ company: "Northstar", tool: "Assistant" });
  });

  it("goes back over the banned-use screen as one step", () => {
    const { flow } = play(H7.facts);
    let at = flow;
    const seen: string[] = [];
    while (view(at).kind !== "entry") {
      at = goBack(at);
      const now = view(at);
      if (now.kind === "question") seen.push(now.fact.step);
    }
    expect(seen.filter((step) => step === "prohibited")).toHaveLength(1);
    expect(at.answers).toEqual(flow.answers);
  });

  it("does not call an extra tick beside a suggestion a contradiction", () => {
    const hints = [{ factId: "p5Scoring", value: "social", quote: "scores behaviour" }];
    const current = view({ ...play({ ...H7.facts, p5Scoring: "both" }).flow, hints });
    if (current.kind !== "check") throw new Error("expected the check screen");
    expect(current.result.review.fired.map((r) => r.ruleId)).not.toContain("contradiction");
  });

  it("stays on the question being looked at again after a reload", () => {
    const back = goBack(goBack(play(H7.facts).flow));
    expect(view(restore(JSON.stringify(back)))).toEqual(view(back));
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

  it("has a title for every rule, and facts for the card come from the engine", () => {
    for (const rule of FULL_RULES) expect(ruleTitle(rule.id), rule.id).toBeTruthy();
    for (const rule of FULL_RULES) expect(ruleTitle(rule.id), rule.id).not.toBe(rule.id);
    expect(FULL_FACTS.length).toBeGreaterThan(0);
  });
});

describe("step states", () => {
  it("splits the sections into done, current and upcoming", () => {
    const at = (current?: "role") =>
      Object.fromEntries(stepStates(current).map((s) => [s.step, s.state]));
    expect(at("role")).toMatchObject({ start: "done", role: "current", verdict: "upcoming" });
    expect(Object.values(at()).every((state) => state === "done")).toBe(true);
    expect(at("role")).not.toHaveProperty("literacy");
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
    // A settled answer outweighs readings that differed (J1).
    expect(fired({ disagreed: ["usesAi"] })).not.toContain("disagreement");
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
      expect(view(flow).kind).toBe("notice");
    },
  );

  it("shows the reason the server gives for an unread page, and falls back when it gives none", () => {
    const said = finishReading(reading, {
      status: "unreadable",
      reason: "login-wall",
      message: "That link leads to a sign-in page.",
    });
    expect(said.note).toBe("That link leads to a sign-in page.");
    for (const message of [undefined, "", 7, "x".repeat(401)]) {
      const flow = finishReading(reading, { status: "unreadable", reason: "refused", message });
      expect(flow.note).toBe("We could not reach that page.");
    }
  });

  it("give advice that works when nothing can be read (T-028)", () => {
    const note = (status: string) => finishReading(reading, { status }).note;
    expect(note("capped")).toBe(
      "We can\u2019t read pages right now. Answer the questions instead; you still get a full report.",
    );
    expect(note("failed")).toBe(
      "We couldn\u2019t read it just now. Try again, or answer the questions instead.",
    );
    expect(finishReading(reading, { status: "ok", hints: [], steered: true }).note).toBe(
      "We took no suggestions from this page. Answer the questions instead.",
    );
    expect(finishReading(reading, { status: "ok", hints: [], truncated: true }).note).toMatch(
      /^We read the first part of a very large page\./,
    );
    expect(finishReading(reading, { status: "ok", hints: [hint], truncated: true }).note).toBe("");
  });

  it("say plainly when the website forbids automated reading", () => {
    const flow = finishReading(reading, { status: "unreadable", reason: "not-allowed" });
    expect(finishReading(reading, { status: "ok", hints: [hint], steered: true }).hints).toEqual(
      [],
    );
    expect(finishReading(reading, { status: "too-many" }).note).toMatch(/Try again/);
    const read = { status: "ok", hints: [hint], model: "ollama:qwen2.5:7b" };
    expect(restore(JSON.stringify(finishReading(reading, read))).model).toBe("ollama:qwen2.5:7b");
    expect(finishReading(reading, { ...read, model: "<b>not a model</b>" }).model).toBe("");
    expect(flow.note).toContain("does not allow automated reading");
    expect(view({ ...flow, acknowledged: true }).kind).toBe("question");
  });

  it("survive a reload, without restarting the reading", () => {
    const saved = JSON.stringify({ ...reading, hints: [hint] });
    expect(restore(saved)).toMatchObject({ hints: [hint], reading: false });
  });
});
