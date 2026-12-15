import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { caseFrom } from "./cases";

describe("caseFrom", () => {
  it("gives the same case whatever order the banned uses were ticked in", () => {
    const { facts } = FULL_SCENARIOS.find(
      (s) => runFull(s.facts).result.review.level !== "automatic",
    )!;
    const id = (ticked: string[]) =>
      caseFrom(
        JSON.stringify({
          started: true,
          company: "Northstar",
          tool: "Screener",
          order: runFull(facts).questionsAsked,
          answers: facts,
          ticked,
        }),
      )!.id;
    expect(id(["b.two", "a.one"])).toBe(id(["a.one", "b.two"]));
  });
});
