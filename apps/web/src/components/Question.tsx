"use client";

import type { Fact, Hint } from "@aag/engine";
import { useEffect, useRef, useState, type ReactNode, useContext } from "react";
import { Changing } from "./Changing";
import { adds, answerText } from "../lib/copy";
import { STEP_NAMES } from "../lib/flow";

interface SheetProps {
  fact: Fact;
  title: string;
  help?: string | undefined;
  ready: boolean;
  onSubmit: () => void;
  onBack: () => void;
  children: ReactNode;
}

/** The one question card: same size every time, its buttons always in the same place. */
export function Sheet({ fact, title, help, ready, onSubmit, onBack, children }: SheetProps) {
  const changing = useContext(Changing);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <form
      className="sheet"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onSubmit();
      }}
    >
      <div className="sheet-body swap">
        {changing && (
          <p className="changing" role="note">
            <span aria-hidden="true">!</span>
            Changing this answer may bring up a few more questions, if it affects your report.
          </p>
        )}
        <p className="section">{STEP_NAMES[fact.step]}</p>
        <fieldset>
          <legend>
            <h1 ref={heading} tabIndex={-1}>
              {title}
            </h1>
          </legend>
          {help && <p className="help">{help}</p>}
          {children}
        </fieldset>
      </div>
      <div className="actions">
        <button type="button" className="quiet back" aria-label="Back" onClick={onBack}>
          <span aria-hidden="true">←</span>
        </button>
        <button type="submit" className="primary" disabled={!ready}>
          Continue
        </button>
      </div>
    </form>
  );
}

interface Props {
  fact: Fact;
  /** The answer given before, when the person came back to this question. */
  previous: string | undefined;
  /** What an AI read on their page about this question, if anything. Never preselected. */
  hint?: Hint | undefined;
  onAnswer: (value: string) => void;
  onBack: () => void;
}

export function Question({ fact, previous, hint, onAnswer, onBack }: Props) {
  const [value, setValue] = useState(previous ?? "");
  return (
    <Sheet
      fact={fact}
      title={fact.question}
      help={fact.help}
      ready={!!value}
      onSubmit={() => onAnswer(value)}
      onBack={onBack}
    >
      {hint && (
        <blockquote className="hint">
          <p>
            <strong>Suggested from what you gave us:</strong> “{hint.quote}”
          </p>
          {value && value !== hint.value && (
            <p className="muted">Your text points to another answer. Yours counts.</p>
          )}
        </blockquote>
      )}
      {fact.options.map((option) => {
        const text = answerText(fact.id, option);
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
              <strong>{text.title}</strong>
              {hint?.value === option.value && <em className="suggested"> Suggested</em>}
              {adds(text) && <small>{text.detail}</small>}
            </span>
          </label>
        );
      })}
      <details className="law">
        <summary>What the law says</summary>
        <p>{fact.why}</p>
      </details>
    </Sheet>
  );
}
