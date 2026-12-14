// Stryker disable all: a test helper, not product code.
// Deterministic answer samples for property tests: the full catalogue is too large to enumerate.
import type { Answers } from "../facts";
import { FULL_FACTS } from "./facts";

/** `count` complete answer sets from a fixed-seed generator, so a failure always reproduces. */
export function randomAnswers(count: number): Answers[] {
  let seed = 2026;
  const next = () => (seed = (seed * 48271) % 2147483647);
  return Array.from({ length: count }, (_, i) =>
    Object.fromEntries(
      FULL_FACTS.map((fact) => {
        // Every other sample leans to each question's first option, so deep paths are reached.
        const pick = i % 2 === 0 && next() % 3 !== 0 ? 0 : next() % fact.options.length;
        return [fact.id, fact.options[pick]?.value ?? "unknown"];
      }),
    ),
  );
}
