"use client";

import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { answerText } from "../lib/copy";

/** A full label that only repeats its headline at length is left out. */
const adds = ({ title, detail }: ReturnType<typeof answerText>) =>
  detail !== undefined && !detail.startsWith(title);
import { factById, hintFor, type Flow } from "../lib/flow";

interface Props {
  flow: Flow;
  onChange: (id: string) => void;
  onConfirm: () => void;
}

export function CheckPanel({ flow, onChange, onConfirm }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <m.section
      className="card"
      initial={{ y: 18, scale: 0.97 }}
      animate={{ y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">Before the result</p>
      <h1 ref={heading} tabIndex={-1}>
        Check your answers
      </h1>
      <p className="muted">Your result is built from these. Change any that are wrong.</p>
      <ul className="facts">
        {flow.order.map((id) => {
          const fact = factById(id)!;
          const chosen = fact.options.find((o) => o.value === flow.answers[id])!;
          const hint = hintFor(flow, id);
          const suggested =
            hint && hint.value !== chosen.value
              ? fact.options.find((o) => o.value === hint.value)
              : undefined;
          return (
            <li key={id} className="row">
              <div style={{ flex: 1 }}>
                <span>{fact.question}</span>
                <strong>{answerText(id, chosen).title}</strong>
                {adds(answerText(id, chosen)) && <span>{answerText(id, chosen).detail}</span>}
                {suggested && (
                  <span>
                    AI suggestion: {answerText(id, suggested).title}, from “{hint!.quote}”
                  </span>
                )}
              </div>
              <button
                type="button"
                className="quiet"
                aria-label={`Change: ${fact.question}`}
                onClick={() => onChange(id)}
              >
                Change
              </button>
            </li>
          );
        })}
      </ul>
      <div className="actions">
        <button type="button" className="primary" onClick={onConfirm}>
          Looks right, show my result
        </button>
      </div>
    </m.section>
  );
}
