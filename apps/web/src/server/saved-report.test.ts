import { FULL_SCENARIOS, LEGAL_CONTENT_VERSION, parseSnapshot, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { countedRules, headline } from "../components/report/model";
import { restore } from "../lib/flow";
import { savedReportFrom } from "./saved-report";

const { facts } = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level !== "automatic")!;
const finished = (extra: object = {}) =>
  JSON.stringify({
    started: true,
    company: "Northstar",
    tool: "Screener",
    order: runFull(facts).questionsAsked,
    answers: facts,
    ...extra,
  });

describe("savedReportFrom", () => {
  it("works the counts out from the answers, and keeps what reopens the same result", () => {
    const report = savedReportFrom(finished({ applies: 99 }))!;
    const rules = countedRules(runFull(facts).result);
    // The numbers on the saved report are the ones the report's own headline shows.
    expect(report.applies + report.cannotTell + report.doesNotApply).toBe(rules.length);
    expect(headline(rules, "T")).toContain(`${report.applies} of ${rules.length}`);
    expect(report.applies).not.toBe(99);
    expect(report.knowledgeVersion).toBe(LEGAL_CONTENT_VERSION);
    expect(restore(report.input).answers).toEqual(restore(finished()).answers);
  });

  it("gives the same id for the same answers, and none for an unfinished check", () => {
    expect(savedReportFrom(finished())!.id).toBe(savedReportFrom(finished())!.id);
    expect(savedReportFrom(finished({ order: [], answers: {} }))).toBeUndefined();
    expect(savedReportFrom("not json")).toBeUndefined();
  });

  it("records a snapshot of every counted rule", () => {
    const report = savedReportFrom(finished())!;
    const snapshot = parseSnapshot(report.ruleSnapshot ?? "")!;
    const counted = countedRules(runFull(facts).result);
    expect(Object.keys(snapshot.rules).sort()).toEqual(counted.map((o) => o.ruleId).sort());
    expect(snapshot.version).toBe(LEGAL_CONTENT_VERSION);
  });
});
