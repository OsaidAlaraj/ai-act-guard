import type { LegalTestStep } from "@aag/engine";
import { STEP_NAMES, stepStates, type StepState } from "../lib/flow";

const SPOKEN: Record<StepState, string> = {
  done: "done",
  current: "you are here",
  upcoming: "still to come",
};

interface Props {
  current: LegalTestStep | undefined;
  /** The sections a question was answered in. */
  asked: readonly LegalTestStep[];
}

/** Where you are: one segment for each section of the test, the count in words, and their names. */
export function Progress({ current, asked }: Props) {
  const steps = stepStates(current);
  const at = steps.findIndex((s) => s.state === "current");
  return (
    <nav className="keel-progress" aria-label="Decision path">
      <div className="keel-seg" aria-hidden="true">
        {steps.map((s) => (
          <i
            key={s.step}
            data-state={s.state === "done" ? "done" : s.state === "current" ? "now" : "next"}
          />
        ))}
      </div>
      <p className="keel-label keel-count">
        {current ? (
          <>
            Step <strong>{at + 1}</strong> of {steps.length} · {STEP_NAMES[current]}
          </>
        ) : (
          <strong>All answered</strong>
        )}
      </p>
      <ol className="sr-only">
        {steps.map((s) => (
          <li key={s.step} aria-current={s.state === "current" ? "step" : undefined}>
            {STEP_NAMES[s.step]}:{" "}
            {s.state === "done" && !asked.includes(s.step) ? "not needed" : SPOKEN[s.state]}
          </li>
        ))}
      </ol>
    </nav>
  );
}
