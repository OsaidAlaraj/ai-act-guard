"use client";

import { useEffect, useRef, useState } from "react";
import { PAGE_FACTS, type Hint } from "@aag/engine";
import { stepRows } from "../lib/read-stream";
import type { Progress } from "../server/read-page";
import { Describe, type Material } from "./Describe";

function useHeadingFocus() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return heading;
}

interface Props {
  /** The page's host name, or undefined when only a file or description was given. */
  host: string | undefined;
  /** What has really been done so far, as the server reports it. */
  steps: readonly Progress[];
  onSkip: () => void;
}

export function Reading({ host, steps, onSkip }: Props) {
  const heading = useHeadingFocus();
  const rows = stepRows(steps, host);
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
        {host && (
          <ol className="read-steps" aria-live="polite" aria-label="What has been read so far">
            {rows.map((row) => (
              <li key={row.key} data-state={row.state}>
                <span className="mark" aria-hidden="true">
                  {row.state === "done" ? "✓" : "…"}
                </span>
                <span className="sr-only">{row.state === "done" ? "Done: " : "Now: "}</span>
                {row.text}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="actions">
        <button type="button" className="quiet" onClick={onSkip}>
          Skip, just ask me
        </button>
      </div>
    </section>
  );
}

/** What the reading found, each with the sentence it came from, before the questions start. */
export function Found({
  host,
  pages,
  hints,
  onContinue,
}: {
  host: string | undefined;
  pages: readonly string[];
  hints: readonly Hint[];
  onContinue: () => void;
}) {
  const heading = useHeadingFocus();
  const n = pages.length;
  return (
    <section className="sheet swap">
      <div className="sheet-body">
        <h1 ref={heading} tabIndex={-1}>
          We read {host ?? "what you added"}
        </h1>
        <p className="muted">
          {n > 0 && `${n} ${n === 1 ? "page" : "pages"} read (${pages.join(", ")}). `}
          {hints.length} {hints.length === 1 ? "thing" : "things"} found. These are suggestions: you
          choose every answer yourself.
        </p>
        <ul className="found">
          {hints.map((hint) => {
            const fact = PAGE_FACTS.find((f) => f.id === hint.factId);
            const label = fact?.options.find((o) => o.value === hint.value)?.label;
            if (!fact || !label) return null;
            return (
              <li key={hint.factId}>
                <strong>{fact.question}</strong>
                <span className="found-answer">Suggested: {label}</span>
                <blockquote className="hint">
                  <p>“{hint.quote}”</p>
                </blockquote>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="actions">
        <button type="button" className="primary" onClick={onContinue}>
          Go to the questions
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
