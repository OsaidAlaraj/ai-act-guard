// What one answer does to the verdicts (T-057), found by evaluating the rules with that answer
// replaced and every other answer kept. Nothing here is a list of what depends on what.
import type { Answers, Fact } from "./facts";
import { FULL_FACTS } from "./full/facts";
import { evaluateFullRules, type FullRuleId } from "./full/rules";

/** The report does not count "the Act covers this tool" as a rule. */
const SCOPE = "2-scope";

/** The rules' results with `fact` answered in each way other than "I don't know" and `except`. */
const otherwise = (answers: Answers, fact: Fact, except?: string) =>
  fact.options
    .filter((o) => o.value !== "unknown" && o.value !== except)
    .map((o) => evaluateFullRules({ ...answers, [fact.id]: o.value }));

/** For each answered question, the rules a different choice there would give another verdict. */
export function answerEffects(answers: Answers): ReadonlyMap<string, readonly FullRuleId[]> {
  const now = evaluateFullRules(answers).filter((o) => o.ruleId !== SCOPE);
  return new Map(
    FULL_FACTS.filter((fact) => answers[fact.id] !== undefined).map((fact) => {
      const others = otherwise(answers, fact, answers[fact.id]);
      const moved = now.filter((o) =>
        others.some((rules) => rules.find((r) => r.ruleId === o.ruleId)!.verdict !== o.verdict),
      );
      return [fact.id, moved.map((o) => o.ruleId)];
    }),
  );
}

/** One question still unanswered, and the open rules that wait on it. */
export interface OpenQuestion {
  readonly factId: string;
  readonly question: string;
  /** Open rules that some answer to this question, on its own, would settle. */
  readonly settles: readonly FullRuleId[];
  /** Open rules that list this question as missing and need another answer as well. */
  readonly alsoNeeded: readonly FullRuleId[];
}

/** The questions open rules are missing, the one that can settle the most first. */
export function openQuestions(answers: Answers): readonly OpenQuestion[] {
  const open = evaluateFullRules(answers).filter((o) => o.verdict === "cannot-tell");
  const missing = new Set(open.flatMap((o) => o.missingFacts));
  return FULL_FACTS.filter((fact) => missing.has(fact.id))
    .map((fact) => {
      const each = otherwise(answers, fact);
      const settles = open
        .map((o) => o.ruleId)
        .filter((id) =>
          each.some((rules) => rules.find((r) => r.ruleId === id)!.verdict !== "cannot-tell"),
        );
      const alsoNeeded = open
        .filter((o) => o.missingFacts.includes(fact.id) && !settles.includes(o.ruleId))
        .map((o) => o.ruleId);
      return { factId: fact.id, question: fact.question, settles, alsoNeeded };
    })
    .sort((a, b) => b.settles.length - a.settles.length);
}

/** The words for one group, the same in the report and on the screen. */
export function openQuestionLines(
  group: OpenQuestion,
  ruleTitle: (ruleId: FullRuleId) => string,
): string[] {
  const names = (ids: readonly FullRuleId[]) => ids.map(ruleTitle).join("; ");
  return [
    ...(group.settles.length
      ? [`One answer here can be enough to settle: ${names(group.settles)}.`]
      : []),
    ...(group.alsoNeeded.length
      ? [`Also needed, together with other answers, for: ${names(group.alsoNeeded)}.`]
      : []),
  ];
}
