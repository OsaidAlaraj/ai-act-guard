"use client";

import type { Fact, Hint } from "@aag/engine";
import { useIsPresent, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type Ref } from "react";
import { answerText } from "../lib/copy";
import { STEP_NAMES, type StepState } from "../lib/flow";

interface Props {
  fact: Fact;
  /** What an AI read on their page about this question, if anything. Never preselected. */
  hint?: Hint | undefined;
  note: string;
  number: number;
  steps: readonly { step: string; state: StepState }[];
  remaining: number;
  onAnswer: (value: string) => void;
  onBack?: (() => void) | undefined;
  /** AnimatePresence measures the leaving card through this. */
  ref?: Ref<HTMLFormElement>;
}

export function Question({
  fact,
  hint,
  note,
  number,
  steps,
  remaining,
  onAnswer,
  onBack,
  ref,
}: Props) {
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
      // Both cards stay solid: the answered one slides off the top, so no text shows through.
      style={{ zIndex: present ? 1 : 2 }}
      initial={still ? { opacity: 0 } : { y: 18, scale: 0.965 }}
      animate={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      exit={
        still
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              x: "-115%",
              rotate: -10,
              opacity: 0,
              transition: {
                duration: 0.5,
                ease: [0.4, 0, 1, 1],
                opacity: { delay: 0.38, duration: 0.12 },
              },
            }
      }
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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
        Question {String(number).padStart(2, "0")} · {STEP_NAMES[fact.step]} ·{" "}
        {remaining > 1 ? `about ${remaining - 1} more` : "last question"}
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
        {note && <p className="muted small">{note}</p>}
        {hint && (
          <blockquote className="hint">
            <p className="label">AI suggestion from your text</p>
            <p>“{hint.quote}”</p>
            {value && value !== hint.value && (
              <p className="muted small">Your text points to another answer. Yours counts.</p>
            )}
          </blockquote>
        )}
        {fact.options.map((option) => {
          const { title, detail } = answerText(fact.id, option);
          return (
            <label className="option" key={option.value}>
              <input
                type="radio"
                name={fact.id}
                value={option.value}
                checked={value === option.value}
                onChange={() => setValue(option.value)}
              />
              <span>
                <strong>{title}</strong>
                {hint?.value === option.value && <em className="suggested">Suggested</em>}
                {detail && <small>{detail}</small>}
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="actions">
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
