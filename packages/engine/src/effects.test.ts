import { describe, expect, it } from "vitest";
import { answerEffects, openQuestions } from "./effects";
import { FULL_FACTS } from "./full/facts";
import { nextFullStep, runFull } from "./full/assessment";
import { evaluateFullRules } from "./full/rules";
import { FULL_SCENARIOS } from "./full/scenarios";
import { findBannedWording } from "./legal-test";
import { blockText, buildReport, type ReportSection } from "./report";
import type { Answers } from "./facts";

/** The answers, plus "I don’t know" to any follow-up the engine then asks. */
function completed(answers: Answers): Answers {
  const all = { ...answers } as Record<string, string>;
  for (let next = nextFullStep(all); next.kind === "question"; next = nextFullStep(all)) {
    all[next.fact.id] = "unknown";
  }
  return all;
}

const canBeUnknown = (id: string) =>
  FULL_FACTS.find((f) => f.id === id)!.options.some((o) => o.value === "unknown");

// Every scripted customer, and each of them again with one answer turned into "I don't know".
// Partial answers are enough for the rules themselves.
const ANSWER_SETS: readonly (readonly [string, Answers])[] = FULL_SCENARIOS.flatMap((s) => [
  [s.id, s.facts] as const,
  ...Object.keys(s.facts)
    .filter(canBeUnknown)
    .map((id) => [`${s.id} ${id}=unknown`, { ...s.facts, [id]: "unknown" }] as const),
]);

// A whole report needs a finished flow, which is slow to build: every scripted customer, and one
// "I don't know" for each question any of them answers.
const REPORT_SETS: readonly (readonly [string, Answers])[] = [
  ...FULL_SCENARIOS.map((s) => [s.id, s.facts] as const),
  ...FULL_FACTS.filter((f) => canBeUnknown(f.id)).flatMap((f) => {
    const s = FULL_SCENARIOS.find((x) => x.facts[f.id] !== undefined);
    return s
      ? [[`${s.id} ${f.id}=unknown`, completed({ ...s.facts, [f.id]: "unknown" })] as const]
      : [];
  }),
];

const reportOf = (answers: Answers): readonly ReportSection[] =>
  buildReport({
    company: "Northstar",
    tool: "Screener",
    link: "",
    answers,
    hints: [],
    disagreed: [],
    model: "",
    result: runFull(answers).result,
    date: "2026-12-14",
    ruleTitle: (rule) => `Rule ${rule}`,
  });
const words = (report: readonly ReportSection[], id: string) =>
  report
    .find((s) => s.id === id)!
    .blocks.map(blockText)
    .join("\n");

const verdicts = (answers: Answers) =>
  new Map(evaluateFullRules(answers).map((o) => [o.ruleId, o.verdict]));

describe("what each answer affected", () => {
  it("counts exactly the rules another choice of that answer would move", () => {
    for (const { facts } of FULL_SCENARIOS) {
      const effects = answerEffects(facts);
      const now = verdicts(facts);
      expect([...effects.keys()].sort()).toEqual(Object.keys(facts).sort());
      for (const [factId, rules] of effects) {
        const others = FULL_FACTS.find((f) => f.id === factId)!
          .options.filter((o) => o.value !== "unknown" && o.value !== facts[factId])
          .map((o) => verdicts({ ...facts, [factId]: o.value }));
        const moved = [...now.keys()].filter(
          (id) => id !== "2-scope" && others.some((v) => v.get(id) !== now.get(id)),
        );
        expect([...rules].sort(), factId).toEqual(moved.sort());
      }
    }
  });

  it("says the number under each answer, and what it means", () => {
    const facts = FULL_SCENARIOS.find((s) => s.id === "H1")!.facts;
    const report = reportOf(facts);
    const reasoning = report.find((s) => s.id === "reasoning")!.blocks;
    expect(blockText(reasoning[0]!)).toContain("every other answer stayed the same");
    const lines = reasoning.flatMap((b) => (b.type === "item" ? b.lines : []));
    const effects = answerEffects(facts);
    const asked = lines.filter((l) => l.startsWith("Your answer: "));
    expect(asked).toHaveLength(effects.size);
    for (const [factId, rules] of effects) {
      const fact = FULL_FACTS.find((f) => f.id === factId)!;
      const at = lines.findIndex((l) => l.startsWith(`Your answer: ${fact.question}`));
      const n = rules.length;
      expect(lines[at + 1], factId).toBe(
        `Changes the verdict of ${n} ${n === 1 ? "rule" : "rules"}.`,
      );
    }
  });
});

describe("open rules grouped by the missing answer", () => {
  it("settles by evaluation: a rule is listed as settled only if some answer settles it", () => {
    let groups = 0;
    for (const [name, answers] of ANSWER_SETS) {
      const open = [...verdicts(answers)].filter(([, v]) => v === "cannot-tell").map(([id]) => id);
      for (const group of openQuestions(answers)) {
        groups += 1;
        const fact = FULL_FACTS.find((f) => f.id === group.factId)!;
        const each = fact.options
          .filter((o) => o.value !== "unknown")
          .map((o) => verdicts({ ...answers, [group.factId]: o.value }));
        const settled = open.filter((id) => each.some((v) => v.get(id) !== "cannot-tell"));
        expect([...group.settles].sort(), name).toEqual(settled.sort());
        for (const id of group.alsoNeeded) {
          expect(open, name).toContain(id);
          expect(group.settles, name).not.toContain(id);
          const rule = evaluateFullRules(answers).find((o) => o.ruleId === id)!;
          expect(rule.missingFacts, name).toContain(group.factId);
        }
      }
    }
    expect(groups).toBeGreaterThan(0);
  });

  it("lists every open rule and every missing question in the report", () => {
    for (const [name, answers] of REPORT_SETS) {
      const missing = words(reportOf(answers), "missing");
      for (const o of evaluateFullRules(answers)) {
        if (o.verdict !== "cannot-tell") continue;
        expect(missing, `${name} ${o.ruleId}`).toContain(`Rule ${o.ruleId}`);
        for (const id of o.missingFacts) {
          expect(missing, `${name} ${id}`).toContain(FULL_FACTS.find((f) => f.id === id)!.question);
        }
      }
      expect(findBannedWording(missing), name).toEqual([]);
    }
  }, 120_000);
});

describe("the data protection impact assessment line (Article 26(9))", () => {
  const LINE = "carry out under Article 35 of the GDPR";

  it("is there exactly when the Art26 rule is not does-not-apply, citing AIA-Art26", () => {
    const seen = new Set<string>();
    for (const [name, answers] of REPORT_SETS) {
      const verdict = verdicts(answers).get("Art26")!;
      seen.add(verdict);
      const block = reportOf(answers)
        .find((s) => s.id === "smallprint")!
        .blocks.find(
          (b) => b.type === "item" && b.heading === "Laws that apply alongside the AI Act",
        )!;
      if (block.type !== "item") throw new Error("an item");
      const shown = verdict !== "does-not-apply";
      expect(
        block.lines.filter((l) => l.includes(LINE)),
        name,
      ).toHaveLength(shown ? 1 : 0);
      expect(block.sources!.includes("AIA-Art26"), name).toBe(shown);
      expect(findBannedWording(blockText(block)), name).toEqual([]);
    }
    expect([...seen].sort()).toEqual(["applies", "cannot-tell", "does-not-apply"]);
  }, 120_000);
});
