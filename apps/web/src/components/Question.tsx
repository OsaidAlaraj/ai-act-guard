"use client";

import type { Fact } from "@aag/engine";
import { useIsPresent, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type Ref } from "react";
import { STEP_NAMES, type StepState } from "../lib/flow";

interface Props {
  fact: Fact;
  number: number;
  steps: readonly { step: string; state: StepState }[];
  remaining: number;
  onAnswer: (value: string) => void;
  onBack?: (() => void) | undefined;
  /** AnimatePresence measures the leaving card through this. */
  ref?: Ref<HTMLFormElement>;
}

export function Question({ fact, number, steps, remaining, onAnswer, onBack, ref }: Props) {
  const [value, setValue] = useState("");
  const present = useIsPresent();
  // Reduced motion: a plain fade, with no first frame away from the resting place.
  const still = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <m.form
      {...(ref ? { ref } : {})}
      className="card"
      // A card on its way out takes no input and is skipped by screen readers.
      inert={!present}
      initial={still ? { opacity: 0 } : { opacity: 0, y: 44, scale: 0.94, rotate: 2.5 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
      // Thrown off the deck to the left.
      exit={{ opacity: 0, x: -220, rotate: -9, transition: { duration: 0.45, ease: "easeIn" } }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      onSubmit={(event) => {
        event.preventDefault();
        if (value) onAnswer(value);
      }}
    >
      <div className="progress" aria-hidden="true">
        {steps
          .filter((s) => s.state !== "not-assessed")
          .map((s) => (
            <i key={s.step} data-state={s.state} />
          ))}
      </div>
      <p className="label">
        Question {String(number).padStart(2, "0")} · {STEP_NAMES[fact.step]}
      </p>
      <fieldset>
        <legend>
          <h1 ref={heading} tabIndex={-1}>
            {fact.question}
          </h1>
        </legend>
        <details className="why">
          <summary>Why we ask</summary>
          <p>{fact.why}</p>
        </details>
        {fact.options.map((option) => (
          <label className="option" key={option.value}>
            <input
              type="radio"
              name={fact.id}
              value={option.value}
              checked={value === option.value}
              onChange={() => setValue(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <span className="muted">
          About {remaining} more {remaining === 1 ? "question" : "questions"}
        </span>
        {onBack && (
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
        )}
        <button type="submit" className="primary" disabled={!value}>
          Continue
        </button>
      </div>
    </m.form>
  );
}
