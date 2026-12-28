import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { caseVerdicts } from "../app/expert/case-standing";
import { assessmentFrom } from "./assessments";
import { savedReportFrom } from "./saved-report";

// F-36: the expert's numbers are the customer's numbers, for every scenario.
describe.each(FULL_SCENARIOS)("counts for $id", ({ facts }) => {
  const saved = JSON.stringify({
    started: true,
    confirmed: true,
    company: "Northstar",
    tool: "Screener",
    order: runFull(facts).questionsAsked,
    answers: facts,
  });

  it("are the same in the expert log, the case queue and the saved report", () => {
    const report = savedReportFrom(saved)!;
    const expected = {
      applies: report.applies,
      cannotTell: report.cannotTell,
      doesNotApply: report.doesNotApply,
    };
    const log = assessmentFrom(saved)!;
    expect({
      applies: log.applies,
      cannotTell: log.cannotTell,
      doesNotApply: log.doesNotApply,
    }).toEqual(expected);
    expect(caseVerdicts(saved)).toEqual({
      applies: report.applies,
      "cannot-tell": report.cannotTell,
      "does-not-apply": report.doesNotApply,
    });
  });
});
