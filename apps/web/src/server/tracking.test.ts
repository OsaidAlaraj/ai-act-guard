import {
  FULL_SCENARIOS,
  LEGAL_CONTENT_VERSION,
  PROVISIONS_2026_11,
  findBannedWording,
  parseSnapshot,
  runFull,
  type Lookup,
} from "@aag/engine";
import { describe, expect, it } from "vitest";
import { VERDICT_WORD } from "../components/keel/verdict";
import { restore, reviewLevelOf, view } from "../lib/flow";
import { savedReportFrom } from "./saved-report";
import { trackingOf } from "./tracking";

const scenario = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const saved = (facts = scenario.facts) =>
  savedReportFrom(
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool: "Screener",
      order: runFull(facts).questionsAsked,
      answers: facts,
    }),
  )!;
const real: Lookup = (id) => PROVISIONS_2026_11.find((p) => p.id === id);
const moved =
  (id: string, appliesFrom: string): Lookup =>
  (x) =>
    x === id ? { ...real(x)!, appliesFrom } : real(x);
const words = Object.values(VERDICT_WORD);
/** Every kind of change the notice can show, for one provision: wording, date, binding, gone, and a new, gone and dated rule. */
function everyKind(report: ReturnType<typeof saved>, id: string) {
  const snap = parseSnapshot(report.ruleSnapshot!)!;
  const ruleId = Object.keys(snap.rules)[0]!;
  const { [ruleId]: first, ...rest } = snap.rules;
  const reshaped = {
    ...snap,
    rules: {
      ...rest,
      "old-rule": first!,
      [Object.keys(rest)[0]!]: { ...Object.values(rest)[0]!, appliesFrom: "2031-05-05" },
    },
  };
  const lookups: Lookup[] = [
    (x) => (x === id ? { ...real(x)!, text: `${real(x)!.text} (amended)` } : real(x)),
    (x) => (x === id ? { ...real(x)!, binding: !real(x)!.binding } : real(x)),
    (x) => (x === id ? undefined : real(x)),
    real,
  ];
  return lookups.map((lookup) =>
    trackingOf(
      { ...report, knowledgeVersion: "2026.09", ruleSnapshot: JSON.stringify(reshaped) },
      lookup,
    ),
  );
}

describe("trackingOf", () => {
  it("says nothing changed for a report the law has not touched", () => {
    const t = trackingOf(saved(), real);
    expect(t.status).toBe("same");
    expect(t.status === "same" && t.line).toBe(
      `Checked against ${LEGAL_CONTENT_VERSION}: none of the rules, dates or articles it rests on has changed.`,
    );
  });

  it("untracked: a report that cannot be compared is never called unchanged, at any version", () => {
    const old = { ...saved(), ruleSnapshot: "", knowledgeVersion: "2026.09" };
    for (const version of ["2026.09", LEGAL_CONTENT_VERSION])
      for (const ruleSnapshot of ["", "{broken", "{}"])
        expect(trackingOf({ ...old, ruleSnapshot, knowledgeVersion: version }, real).status).toBe(
          "untracked",
        );
  });

  it("labels a changed article as binding text or guidance without a lookup passed in", () => {
    const report = saved();
    const snap = parseSnapshot(report.ruleSnapshot!)!;
    const [id, was] = Object.entries(snap.sources)[0]!;
    const edited = { ...snap, sources: { ...snap.sources, [id]: { ...was, fp: "old" } } };
    const t = trackingOf({ ...report, ruleSnapshot: JSON.stringify(edited) });
    if (t.status !== "affected") throw new Error("expected affected");
    expect(t.sources[0]!.line).toMatch(/\((binding text|guidance)\)/);
  });

  it("names a moved date in words, and the rules it touches", () => {
    const report = saved();
    const snap = parseSnapshot(report.ruleSnapshot!)!;
    const id = Object.keys(snap.sources).find((s) => real(s)?.appliesFrom === "2027-12-02")!;
    const t = trackingOf({ ...report, knowledgeVersion: "2026.09" }, moved(id, "2028-01-01"));
    if (t.status !== "affected") throw new Error(`expected affected, got ${t.status}`);
    const line = t.sources.find((s) => s.line.includes("1 January 2028"))!;
    expect(line.line).toContain("2 December 2027");
    expect(line.ruleCount).toBeGreaterThan(0);
    expect(t.headline).toContain("2026.09");
  });

  it("shows a flipped verdict with the verdict words only", () => {
    const report = saved();
    const snap = parseSnapshot(report.ruleSnapshot!)!;
    const [id, rule] = Object.entries(snap.rules).find(([, r]) => r.verdict === "applies")!;
    const edited = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, verdict: "does-not-apply" } },
    };
    const t = trackingOf({ ...report, ruleSnapshot: JSON.stringify(edited) }, real);
    if (t.status !== "affected") throw new Error("expected affected");
    expect(t.rules).toEqual([
      expect.objectContaining({ from: VERDICT_WORD["does-not-apply"], to: VERDICT_WORD.applies }),
    ]);
  });

  it("reads the review level as the report's own view does, with and without an expert asked for", () => {
    // One scenario per review level the engine produces (restore is slow, so not all of them).
    const levelOf = (facts: typeof scenario.facts) => runFull(facts).result.review.level;
    const onePerLevel = [...new Map(FULL_SCENARIOS.map((x) => [levelOf(x.facts), x])).values()];
    expect(onePerLevel.length).toBeGreaterThan(1);
    for (const s of onePerLevel) {
      for (const expertRequested of [false, true]) {
        const input = JSON.stringify({
          started: true,
          order: runFull(s.facts).questionsAsked,
          answers: s.facts,
          expertRequested,
        });
        const shown = view({ ...restore(input), confirmed: true, reading: false });
        expect(shown.kind).toBe("result");
        expect(reviewLevelOf(input), `${s.id} ${expertRequested}`).toBe(
          shown.kind === "result" ? shown.result.review.level : undefined,
        );
      }
    }
  }, 120_000);

  it("adds a lawyer line only when the current review level is not automatic", () => {
    const flip = (facts: typeof scenario.facts) => {
      const report = saved(facts);
      const snap = parseSnapshot(report.ruleSnapshot!)!;
      const [id, rule] = Object.entries(snap.rules)[0]!;
      const verdict = rule.verdict === "applies" ? "does-not-apply" : "applies";
      const edited = { ...snap, rules: { ...snap.rules, [id]: { ...rule, verdict } } };
      return trackingOf({ ...report, ruleSnapshot: JSON.stringify(edited) }, real);
    };
    const levelOf = (facts: typeof scenario.facts) => runFull(facts).result.review.level;
    const auto = FULL_SCENARIOS.find((s) => levelOf(s.facts) === "automatic");
    const manual = FULL_SCENARIOS.find((s) => levelOf(s.facts) !== "automatic")!;
    const t = flip(manual.facts);
    expect(t.status === "affected" && t.lawyerLine).toMatch(/lawyer/);
    if (auto) {
      const u = flip(auto.facts);
      expect(u.status === "affected" && u.lawyerLine).toBeUndefined();
    }
  });

  it("uses only the verdict words and no banned wording, for every kind of change", () => {
    // Every provision any scenario cites, once (its words do not depend on the scenario).
    const done = new Set<string>();
    for (const s of FULL_SCENARIOS) {
      const report = saved(s.facts);
      const snap = parseSnapshot(report.ruleSnapshot!)!;
      for (const id of Object.keys(snap.sources).filter((x) => !done.has(x))) {
        done.add(id);
        const t = trackingOf({ ...report, knowledgeVersion: "2026.09" }, moved(id, "2099-01-01"));
        expect(t.status, `${s.id} ${id}`).toBe("affected");
        expect(findBannedWording(JSON.stringify(t)), `${s.id} ${id}`).toEqual([]);
        expect(
          findBannedWording(JSON.stringify(everyKind(report, id))),
          `${s.id} ${id} kinds`,
        ).toEqual([]);
        for (const r of t.status === "affected" ? t.rules : []) {
          // Only a flipped verdict carries verdict words; the other kinds carry none.
          if (r.from !== undefined) expect(words).toContain(r.from);
          if (r.to !== undefined) expect(words).toContain(r.to);
        }
      }
    }
    expect(done.size).toBeGreaterThan(40);
  }, 120_000);
});
