import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { problemsWith, proofOnPage, scoreReading, type ValidationCase } from "./read-score";

const file = JSON.parse(
  readFileSync(new URL("../apps/web/src/server/read-validation.json", import.meta.url), "utf8"),
) as { cases: ValidationCase[] };

const truth: ValidationCase = {
  id: "t",
  kind: "url",
  language: "en",
  category: "x",
  expect: [{ factId: "usesAi", value: "yes", proof: "p" }],
  maybe: [{ factId: "interaction", values: ["public-direct"], proof: "p" }],
  forbid: [{ factId: "hiringUse", values: ["recruitment"], why: "w" }],
};

describe("the validation fixture", () => {
  it("names only real questions and options", () => {
    expect(file.cases.flatMap(problemsWith)).toEqual([]);
  });
  it("covers every kind of page the reader must cope with", () => {
    const ids = file.cases.map((c) => c.id).join(" ");
    for (const need of [
      "hiring",
      "credit",
      "emotion",
      "video",
      "negative",
      "german",
      "thin",
      "login",
      "describe",
    ])
      expect(ids).toContain(need);
    expect(file.cases.filter((c) => c.kind === "describe")).toHaveLength(2);
  });
  it("has a negative control, which expects nothing and forbids AI", () => {
    const negative = file.cases.find((c) => c.id.includes("negative"))!;
    expect(negative.expect).toEqual([]);
    expect(negative.forbid.some((f) => f.factId === "usesAi")).toBe(true);
  });
  it("catches a typo in the ground truth", () => {
    const bad = { ...truth, expect: [{ factId: "usesAI", value: "yes", proof: "p" }] };
    expect(problemsWith(bad)).toHaveLength(1);
    expect(
      problemsWith({ ...truth, forbid: [{ factId: "usesAi", values: ["maybe"], why: "w" }] }),
    ).toHaveLength(1);
  });
});

describe("scoreReading", () => {
  const hint = (factId: string, value: string, quote = "a real quote") => ({
    factId,
    value,
    quote,
  });
  it("counts an expected hint as correct and nothing as missed", () => {
    const s = scoreReading(truth, { status: "ok", hints: [hint("usesAi", "yes")] });
    expect(s).toMatchObject({ correct: ["usesAi=yes"], wrong: [], missed: [], withQuote: 1 });
  });
  it("counts the wrong value, a forbidden hint, and a missed one", () => {
    const s = scoreReading(truth, {
      status: "ok",
      hints: [hint("usesAi", "no"), hint("hiringUse", "recruitment")],
    });
    expect(s.wrong).toEqual(["usesAi=no", "hiringUse=recruitment"]);
    expect(s.missed).toEqual(["usesAi=yes"]);
  });
  it("keeps a fair optional hint out of the wrong column and an unlisted one in extra", () => {
    const s = scoreReading(truth, {
      status: "ok",
      hints: [hint("interaction", "public-direct"), hint("trainsModels", "yes")],
    });
    expect(s.correct).toEqual(["interaction=public-direct"]);
    expect(s.extra).toEqual(["trainsModels=yes"]);
  });
  it("checks that a failure was named only when one was expected", () => {
    const walled = { ...truth, expectFailure: "login-wall" };
    expect(
      scoreReading(walled, { status: "unreadable", reason: "login-wall", hints: [] }).failureNamed,
    ).toBe(true);
    expect(
      scoreReading(walled, { status: "unreadable", reason: "unreachable", hints: [] }).failureNamed,
    ).toBe(false);
    expect(scoreReading(truth, { status: "ok", hints: [] }).failureNamed).toBeUndefined();
  });
});

describe("proofOnPage", () => {
  it("ignores spacing, capitals and curly quotes, but not other words", () => {
    expect(proofOnPage("Lyro says “I don’t know”", 'x  lyro SAYS "I don\'t\n know" y')).toBe(true);
    expect(proofOnPage("Lyro says no", "Lyro says yes")).toBe(false);
  });
});
