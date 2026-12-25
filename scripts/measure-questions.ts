// How many questions the full track asks to reach every verdict, per scripted scenario, and how
// early each rule is settled. "catalogue" is the old order (first open question in the fact list);
// "ranked" is the order the engine now asks in (the question settling the most open rules first).
// Run: pnpm exec tsx scripts/measure-questions.ts [--json]
import {
  FULL_FACTS,
  FULL_SCENARIOS,
  evaluateFullRules,
  rankedQuestions,
  runFull,
} from "../packages/engine/src";

type Answers = Record<string, string>;

/** Replay a script in a chosen order; return the questions asked and the sum, over rules, of the
 * number of questions answered before each rule stopped being "can't tell yet". */
function replay(facts: Answers, pickCatalogue: boolean) {
  const answers: Answers = {};
  const asked: string[] = [];
  const settledAt = new Map<string, number>();
  const note = () => {
    for (const o of evaluateFullRules(answers))
      if (o.verdict !== "cannot-tell" && !settledAt.has(o.ruleId))
        settledAt.set(o.ruleId, asked.length);
  };
  note();
  for (;;) {
    const options = rankedQuestions(answers);
    if (!options.length) break;
    const pick = pickCatalogue
      ? [...options].sort(
          (a, b) =>
            FULL_FACTS.findIndex((f) => f.id === a.fact.id) -
            FULL_FACTS.findIndex((f) => f.id === b.fact.id),
        )[0]!
      : options[0]!;
    // The old order can ask a question the script never needed; it is answered "no" (or the first
    // answer that is not "unknown"), and the question still counts.
    const value =
      facts[pick.fact.id] ??
      (pick.fact.options.find((o) => o.value === "no") ??
        pick.fact.options.find((o) => o.value !== "unknown"))!.value;
    answers[pick.fact.id] = value;
    asked.push(pick.fact.id);
    note();
  }
  const rules = evaluateFullRules(answers).map((o) => o.ruleId);
  const settleCost = rules.reduce((n, id) => n + (settledAt.get(id) ?? asked.length), 0);
  return { asked, settleCost };
}

const rows = FULL_SCENARIOS.map((s) => {
  const run = runFull(s.facts);
  const ranked = replay(s.facts, false);
  const catalogue = replay(s.facts, true);
  return {
    id: s.id,
    asked: run.questionsAsked.length,
    catalogueAsked: catalogue.asked.length,
    rankedSettleCost: ranked.settleCost,
    catalogueSettleCost: catalogue.settleCost,
    order: run.questionsAsked,
  };
});
const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + f(r), 0);
if (process.argv.includes("--json")) {
  console.log(JSON.stringify(rows));
} else {
  console.log("id    asked(ranked) asked(catalogue) settle-cost(ranked) settle-cost(catalogue)");
  for (const r of rows)
    console.log(
      `${r.id.padEnd(5)} ${String(r.asked).padStart(5)} ${String(r.catalogueAsked).padStart(15)} ${String(r.rankedSettleCost).padStart(20)} ${String(r.catalogueSettleCost).padStart(22)}`,
    );
  console.log(
    `scenarios ${rows.length}; questions ranked ${sum((r) => r.asked)} catalogue ${sum((r) => r.catalogueAsked)}; ` +
      `settle-cost ranked ${sum((r) => r.rankedSettleCost)} catalogue ${sum((r) => r.catalogueSettleCost)}`,
  );
}
