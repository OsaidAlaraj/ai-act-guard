// The 3-run stability check (D13.4, adr-005): the model reads facts three times; only facts every
// run agrees on are kept as hints, and any disagreement is escalated.
import type { Answers } from "./facts";

export const EXTRACTION_RUNS = 3;

export interface ExtractionComparison {
  readonly agreed: Answers;
  readonly disagreed: readonly string[];
}

/**
 * `needed` is how many runs must give a fact for it to count; every run by default. Whatever its
 * value, two different values for one fact are always a disagreement.
 */
export function compareExtractions(
  runs: readonly Answers[],
  needed: number = runs.length,
): ExtractionComparison {
  if (runs.length !== EXTRACTION_RUNS) {
    throw new Error(`The stability check needs ${EXTRACTION_RUNS} runs, got ${runs.length}`);
  }
  const ids = [...new Set(runs.flatMap((run) => Object.keys(run)))].sort();
  const agreed = new Map<string, string>();
  const disagreed: string[] = [];
  for (const id of ids) {
    const found = runs.flatMap((run) => (Object.hasOwn(run, id) ? [run[id]!] : []));
    // Only different values are a disagreement; a run that says nothing just drops the suggestion.
    if (new Set(found).size > 1) disagreed.push(id);
    else if (found.length >= needed) agreed.set(id, found[0]!);
  }
  return { agreed: Object.fromEntries(agreed), disagreed };
}
