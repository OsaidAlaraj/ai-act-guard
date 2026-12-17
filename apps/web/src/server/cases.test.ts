import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { checkId, caseFrom } from "./cases";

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

describe("the check id", () => {
  it("is taken only when it is a real random id", () => {
    const id = "3f1c2b9a-5d4e-4c8f-9a1b-2c3d4e5f6a7b";
    expect(checkId(JSON.stringify({ check: id }))).toBe(id);
    for (const check of ["0123456789abcdef01234567------------", "-".repeat(36)]) {
      expect(checkId(JSON.stringify({ check }))).toBeUndefined();
    }
  });
});
