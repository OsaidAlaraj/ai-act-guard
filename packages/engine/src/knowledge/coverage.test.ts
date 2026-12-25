// T-052: every provision in the knowledge base is cited by a rule or the report, or is on a short
// list of provisions left out on purpose, each with its reason. The set of provisions comes from the
// knowledge base itself, so a provision that is added or renamed makes this test fail until a rule
// cites it or the exclusion list says why not (.claude/rules/coverage-derives-its-domain.md).
import { describe, expect, it } from "vitest";
import { runFull } from "../full/assessment";
import { evaluateFullRules } from "../full/rules";
import { FULL_SCENARIOS } from "../full/scenarios";
import { FULL_FACTS } from "../full/facts";
import { randomAnswers } from "../full/testing";
import { buildReport } from "../report";
import { PROVISIONS_2026_11 } from "./aia-2026-11";

/** Provisions kept in the knowledge base that no rule or report line cites, and why. */
export const EXCLUDED: Readonly<Record<string, string>> = {};

type Answers = Record<string, string>;

/** Every answer set the suite can reach: the scenarios, each with every single answer changed, and samples. */
function sweep(): Answers[] {
  const sets: Answers[] = FULL_SCENARIOS.map((s) => ({ ...s.facts }));
  for (const s of FULL_SCENARIOS)
    for (const fact of FULL_FACTS)
      for (const option of fact.options) sets.push({ ...s.facts, [fact.id]: option.value });
  return [...sets, ...randomAnswers(200)];
}

/** Citations as a reader meets them: on a verdict, or as a source line in the report. */
export function citedIds(): Set<string> {
  const ids = new Set<string>();
  for (const answers of sweep())
    for (const found of evaluateFullRules(answers)) for (const id of found.citations) ids.add(id);
  for (const s of FULL_SCENARIOS) {
    const sections = buildReport({
      company: "Northstar",
      tool: "Screener",
      link: "",
      answers: s.facts,
      hints: [],
      disagreed: [],
      model: "",
      result: runFull(s.facts).result,
      date: "2026-12-14",
      ruleTitle: (rule) => `Rule ${rule}`,
    });
    for (const section of sections)
      for (const block of section.blocks)
        if (block.type === "item") for (const id of block.sources ?? []) ids.add(id);
  }
  return ids;
}

/** What the test reports: provisions in the knowledge base that nothing cites and nothing excuses. */
export function uncited(
  known: readonly string[],
  cited: ReadonlySet<string>,
  excluded: Readonly<Record<string, string>>,
): string[] {
  return known.filter((id) => !cited.has(id) && !(id in excluded));
}

describe("every provision in the knowledge base is used or excluded with a reason", () => {
  const known = PROVISIONS_2026_11.map((p) => p.id);
  const cited = citedIds();

  it("has no provision that is neither cited nor excluded", () => {
    expect(uncited(known, cited, EXCLUDED)).toEqual([]);
  });

  it("fails closed: a provision added to the knowledge base without a rule is caught", () => {
    expect(uncited([...known, "AIA-Art999"], cited, EXCLUDED)).toEqual(["AIA-Art999"]);
  });

  it("fails closed: a renamed provision is caught as both uncited and unknown", () => {
    const renamed = known.map((id) => (id === "AIA-Art85" ? "AIA-Art85-renamed" : id));
    expect(uncited(renamed, cited, EXCLUDED)).toEqual(["AIA-Art85-renamed"]);
  });

  it("keeps the exclusion list honest: every entry exists, is really uncited, and has a reason", () => {
    for (const [id, reason] of Object.entries(EXCLUDED)) {
      expect(known, id).toContain(id);
      expect(cited.has(id), `${id} is cited, so it does not belong on the list`).toBe(false);
      expect(reason.length, id).toBeGreaterThan(20);
    }
  });

  it("every id a rule or the report cites is in the knowledge base", () => {
    for (const id of cited) expect(known, id).toContain(id);
  });

  it("the probe works: Article 85, which no rule cited before T-052, is now cited", () => {
    expect(cited.has("AIA-Art85")).toBe(true);
  });
});
