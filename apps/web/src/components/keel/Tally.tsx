import type { StepVerdict } from "@aag/engine";
import { VerdictMark } from "./VerdictDisc";
import { COUNT_WORD, VERDICT_ORDER, countVerdicts } from "./verdict";

/** One small disc per rule, then the counts as text. Counts only, never a score. */
export function Tally({
  verdicts,
  marks = false,
}: {
  verdicts: readonly StepVerdict[];
  /** Puts the verdict's sign beside each count, where the row of discs is not shown. */
  marks?: boolean;
}) {
  const counts = countVerdicts(verdicts);
  const sorted = VERDICT_ORDER.flatMap((v) => verdicts.filter((x) => x === v));
  return (
    <div role="group" aria-label="Rules by verdict">
      <p className="keel-tally-discs" aria-hidden="true">
        {sorted.map((v, i) => (
          <VerdictMark key={i} verdict={v} size="sm" />
        ))}
      </p>
      <p className="keel-tally-counts">
        {VERDICT_ORDER.map((v) => (
          <span key={v}>
            {marks && (
              <span className="keel-tally-mark" aria-hidden="true">
                <VerdictMark verdict={v} size="sm" />
              </span>
            )}
            <b>{counts[v]}</b> {COUNT_WORD[v]}
          </span>
        ))}
      </p>
    </div>
  );
}
