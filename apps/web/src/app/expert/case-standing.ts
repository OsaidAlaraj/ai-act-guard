import type { StepVerdict } from "@aag/engine";
import { countedRules } from "../../components/report/model";
import { restore, view } from "../../lib/flow";
import { REFERENCE_PARTS } from "./parts";

/** The five steps of an expert's work on a case; a case shows only how many it has passed. */
export const CASE_STEPS = 5;

/** What the engine says about a case: counts of its rules by verdict, or none if it can't be read. */
export function caseVerdicts(input: string): Readonly<Record<StepVerdict, number>> | undefined {
  const current = view(restore(input));
  if (current.kind !== "result") return undefined;
  const counts = { applies: 0, "cannot-tell": 0, "does-not-apply": 0 };
  for (const o of countedRules(current.result)) counts[o.verdict] += 1;
  return counts;
}

/** The case's headline verdict: open rules are what the expert is there for. */
export function headline(counts: Readonly<Record<StepVerdict, number>>): StepVerdict {
  if (counts["cannot-tell"] > 0) return "cannot-tell";
  return counts.applies > 0 ? "applies" : "does-not-apply";
}

/**
 * How far an expert has come with a case:
 * 1 received · 2 described (case written up) · 3 reference answer started · 4 every part answered ·
 * 5 marked as answered.
 */
export function stepOf(c: { done: boolean; parts: number; description: string | null }): number {
  if (c.done) return 5;
  if (c.parts >= REFERENCE_PARTS.length) return 4;
  if (c.parts > 0) return 3;
  return c.description ? 2 : 1;
}
