// J12: a bought tool gets the check on the vendor's notice, worded for when people talk to it.
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { restore } from "./flow";
import { reportSections } from "./report-input";

function sections(id: string, who?: string) {
  const script = FULL_SCENARIOS.find((s) => s.id === id)!.facts;
  const facts = who ? { ...script, interaction: who } : script;
  const order = runFull(facts).questionsAsked;
  const flow = restore(JSON.stringify({ tool: "T", company: "C", answers: facts, order }));
  return JSON.stringify(reportSections(flow, runFull(flow.answers).result, "2026-12-15"));
}

const TASK = "your vendor tells";
const IF = "If people talk to your tool directly, does it tell them";

describe("the vendor's duty to say it is AI", () => {
  it("is a plain task when the public talks to a bought tool", () => {
    const bought = sections("H7");
    expect(bought).toContain("Check that your vendor tells the people who talk to this tool");
    expect(bought).not.toContain(IF);
  });

  it.each(["staff-direct", "staff-assist-reviewed"])("covers staff too (%s)", (who) => {
    const bought = sections("H7", who);
    expect(bought).toContain("Check that your vendor tells your staff it is AI, unless");
    expect(bought).toContain("Does your tool tell people that they are dealing with an AI");
  });

  it("stays conditional when the firm cannot say who talks to it", () => {
    const bought = sections("H7", "unknown");
    expect(bought).toContain("If people talk to this tool, check that your vendor");
    expect(bought).toContain(IF);
  });

  it("is not added for a firm that built its tool", () => {
    expect(sections("H2")).not.toContain(TASK);
  });
});
