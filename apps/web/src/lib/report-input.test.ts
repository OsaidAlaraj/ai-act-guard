// J12: a bought tool gets the check on the vendor's notice, worded for when people talk to it.
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { restore } from "./flow";
import { reportSections } from "./report-input";

function sections(id: string) {
  const { facts } = FULL_SCENARIOS.find((s) => s.id === id)!;
  const order = runFull(facts).questionsAsked;
  const flow = restore(JSON.stringify({ tool: "T", company: "C", answers: facts, order }));
  return JSON.stringify(reportSections(flow, runFull(flow.answers).result, "2026-12-15"));
}

describe("the vendor's duty to say it is AI", () => {
  it("is a task and a conditional letter question for a bought tool", () => {
    const bought = sections("H7");
    expect(bought).toContain("check that your vendor tells them it is AI.");
    expect(bought).toContain("If people talk to your tool directly, does it tell them");
  });

  it("is not added for a firm that built its tool", () => {
    expect(sections("H2")).not.toContain("check that your vendor");
  });
});
