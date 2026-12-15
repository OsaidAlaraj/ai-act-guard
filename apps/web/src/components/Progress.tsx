import type { LegalTestStep } from "@aag/engine";
import { STEP_NAMES, stepStates, type StepState } from "../lib/flow";

const SPOKEN: Record<StepState, string> = {
  done: "done",
  current: "you are here",
  upcoming: "still to come",
};

interface Props {
  current: LegalTestStep | undefined;
  /** Screens answered before this one, and how many are likely in all. */
  answered: number;
  total: number;
}

/** Where you are: a count, a bar that fills, and the sections of the test in order. */
export function Progress({ current, answered, total }: Props) {
  const done = current ? answered : total;
  return (
    <nav className="progress" aria-label="Decision path">
      <p className="progress-count">
        {current ? (
          <>
            <strong>{Math.min(answered + 1, total)}</strong> of about {total}
          </>
        ) : (
          <strong>All answered</strong>
        )}
      </p>
      <div className="bar" aria-hidden="true">
        <i style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>
      <ol>
        {stepStates(current).map((s) => (
          <li
            key={s.step}
            data-state={s.state}
            aria-current={s.state === "current" ? "step" : undefined}
          >
            <i aria-hidden="true" />
            {STEP_NAMES[s.step]}
            <span className="sr">: {SPOKEN[s.state]}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
