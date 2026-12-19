import type { StepVerdict } from "@aag/engine";

/** Words only: the product never scores. The mark beside each word is drawn in VerdictDisc. */
export const VERDICT_WORD: Record<StepVerdict, string> = {
  applies: "Applies",
  "cannot-tell": "Can’t tell yet",
  "does-not-apply": "Doesn’t apply",
};

/** The order a tally lists them in: what needs action first. */
export const VERDICT_ORDER: readonly StepVerdict[] = ["applies", "cannot-tell", "does-not-apply"];

const COUNT_WORD: Record<StepVerdict, string> = {
  applies: "apply",
  "cannot-tell": "can’t tell yet",
  "does-not-apply": "don’t apply",
};

export type VerdictCounts = Record<StepVerdict, number>;

export function countVerdicts(verdicts: readonly StepVerdict[]): VerdictCounts {
  const counts: VerdictCounts = { applies: 0, "cannot-tell": 0, "does-not-apply": 0 };
  for (const v of verdicts) counts[v] += 1;
  return counts;
}

/** "3 apply · 2 can’t tell yet · 9 don’t apply" */
export function tallyText(counts: VerdictCounts): string {
  return VERDICT_ORDER.map((v) => `${counts[v]} ${COUNT_WORD[v]}`).join(" · ");
}

export { COUNT_WORD };
