import type { LegalTestStep } from "@aag/engine";
import { STEP_NAMES, stepStates, type StepState } from "../lib/flow";

const SPOKEN: Record<StepState, string> = {
  done: "done",
  current: "you are here",
  upcoming: "still to come",
};

/** The bar always has nine segments; the count in words says how many questions that stands for. */
export const SEGMENTS = 9;

/** How many of the nine are filled: whole segments only, never more than the answers so far. */
export function filledSegments(answered: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(SEGMENTS, Math.floor((answered * SEGMENTS) / total));
}

interface Props {
  current: LegalTestStep | undefined;
  /** Screens answered before this one, and how many are likely in all. */
  answered: number;
  total: number;
}

/** Where you are: nine segments, the count in words, and the sections of the test in order. */
export function Progress({ current, answered, total }: Props) {
  const filled = current ? filledSegments(answered, total) : SEGMENTS;
  return (
    <nav className="keel-progress" aria-label="Decision path">
      <div className="keel-seg" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <i key={i} data-state={i < filled ? "done" : i === filled && current ? "now" : "next"} />
        ))}
      </div>
      <p className="keel-label keel-count">
        {current ? (
          <>
            Question <strong>{Math.min(answered + 1, total)}</strong> of about {total} ·{" "}
            {STEP_NAMES[current]}
          </>
        ) : (
          <strong>All answered</strong>
        )}
      </p>
      <ol className="sr-only">
        {stepStates(current).map((s) => (
          <li key={s.step} aria-current={s.state === "current" ? "step" : undefined}>
            {STEP_NAMES[s.step]}: {SPOKEN[s.state]}
          </li>
        ))}
      </ol>
    </nav>
  );
}
