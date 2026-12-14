"use client";

import type { Fact } from "@aag/engine";
import { useIsPresent } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type Ref } from "react";
import { STEP_NAMES } from "../lib/flow";

interface Props {
  fact: Fact;
  remaining: number;
  onAnswer: (value: string) => void;
  onBack?: (() => void) | undefined;
  /** AnimatePresence measures the leaving card through this. */
  ref?: Ref<HTMLFormElement>;
}

export function Question({ fact, remaining, onAnswer, onBack, ref }: Props) {
  const [value, setValue] = useState("");
  const present = useIsPresent();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <m.form
      {...(ref ? { ref } : {})}
      className="card arrives"
      // A card on its way out takes no input and is skipped by screen readers.
      inert={!present}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      onSubmit={(event) => {
        event.preventDefault();
        if (value) onAnswer(value);
      }}
    >
      <p className="muted">{STEP_NAMES[fact.step]}</p>
      <fieldset>
        <legend>
          <h1 ref={heading} tabIndex={-1}>
            {fact.question}
          </h1>
        </legend>
        <details>
          <summary>Why we ask</summary>
          <p className="muted">{fact.why}</p>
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
      <div className="row">
        <button type="submit" className="primary" disabled={!value}>
          Continue
        </button>
        <span className="muted">
          About {remaining} more {remaining === 1 ? "question" : "questions"}
        </span>
        {onBack && (
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
        )}
      </div>
    </m.form>
  );
}
