import { FULL_SCENARIOS, runFull, todoKeys } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { tasksOf } from "../components/report/model";
import { restore, view } from "../lib/flow";
import { savedReportFrom } from "./saved-report";
import { keyedTasks, today } from "./report-todos";

const saved = (facts: Record<string, string>) =>
  savedReportFrom(
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool: "Screener",
      order: runFull(facts).questionsAsked,
      answers: facts,
    }),
  )!.input;

// Every scenario takes seconds to work out; a spread from the start keeps this test quick.
const SAMPLE = 4;

describe("keyedTasks", () => {
  it("keys the report's own to-do list, for a spread of scenarios, never a typed list", () => {
    let withSteps = 0;
    for (const scenario of FULL_SCENARIOS.slice(0, SAMPLE)) {
      const input = saved(scenario.facts);
      const flow = restore(input);
      const current = view({ ...flow, confirmed: true, reading: false });
      if (current.kind !== "result") throw new Error(scenario.id);
      const titles = tasksOf(flow, current.result).map((t) => t.title);
      const keyed = keyedTasks(input);
      expect(keyed.map((t) => t.title)).toEqual(titles);
      expect(keyed.map((t) => t.key)).toEqual(todoKeys(titles));
      expect(new Set(keyed.map((t) => t.key)).size).toBe(keyed.length);
      if (keyed.length > 0) withSteps += 1;
    }
    // The witness: the loop did meet real to-dos.
    expect(withSteps).toBeGreaterThan(0);
  }, 60_000);

  it("gives nothing for a saved flow without a finished result", () => {
    expect(keyedTasks("not json")).toEqual([]);
    expect(keyedTasks(JSON.stringify({ started: true, answers: {} }))).toEqual([]);
  });
});

describe("today", () => {
  it("is the UTC day", () => {
    expect(today(new Date("2026-12-31T23:59:59Z"))).toBe("2026-12-31");
    expect(today(new Date("2027-01-01T00:00:00Z"))).toBe("2027-01-01");
  });
});
