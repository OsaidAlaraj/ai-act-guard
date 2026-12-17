"use client";

import { useEffect, useRef, useState } from "react";
import { Describe, type Material } from "./Describe";

function useHeadingFocus() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return heading;
}

interface Props {
  /** The page's host name, or undefined when only a file or description was given. */
  host: string | undefined;
  onSkip: () => void;
}

export function Reading({ host, onSkip }: Props) {
  const heading = useHeadingFocus();
  return (
    <section className="sheet swap">
      <div className="sheet-body centred">
        <div className="scan" aria-hidden="true" />
        <p className="still">Reading…</p>
        <h1 ref={heading} tabIndex={-1}>
          Reading {host ?? "what you added"}
        </h1>
        <p className="muted">
          An AI model looks for facts that can save you time. This can take a minute. What it finds
          is only a suggestion: you choose every answer yourself.
        </p>
      </div>
      <div className="actions">
        <button type="button" className="quiet" onClick={onSkip}>
          Skip, just ask me
        </button>
      </div>
    </section>
  );
}

/** Why nothing was suggested, and what to do about it. */
export function Notice({
  note,
  value,
  onContinue,
  onAdd,
}: {
  note: string;
  value: Material;
  onContinue: () => void;
  onAdd: (value: Material) => void;
}) {
  const heading = useHeadingFocus();
  const [adding, setAdding] = useState(false);
  // When reading itself is off, adding more for it to read would end the same way.
  const off = note.startsWith("We can’t read pages right now");
  return (
    <section className="sheet swap">
      <div className="sheet-body centred">
        <h1 ref={heading} tabIndex={-1}>
          No suggestions this time
        </h1>
        <p className="notice">{note}</p>
        <p className="muted">
          {off
            ? "Answer the questions. You choose every answer yourself anyway."
            : "You can add a file or a few words for it to read instead, or go straight to the questions. Your result does not depend on this."}
        </p>
      </div>
      <div className="actions">
        {!off && (
          <button type="button" className="secondary" onClick={() => setAdding(true)}>
            Add a file or description
          </button>
        )}
        <button type="button" className="primary" onClick={onContinue}>
          Ask me the questions
        </button>
      </div>
      <Describe open={adding} value={value} onClose={() => setAdding(false)} onSave={onAdd} />
    </section>
  );
}
