"use client";

import { useEffect, useRef, useState } from "react";
import { PAGE_FACTS, type Hint } from "@aag/engine";
import { stepRows } from "../lib/read-stream";
import type { Progress } from "../server/read-page";
import { Describe, type Material } from "./Describe";
import { Button } from "./keel/Button";
import { VerdictMark } from "./keel/VerdictDisc";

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
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const id = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1_000)),
      1_000,
    );
    return () => window.clearInterval(id);
  }, []);
  return (
    <section className="sheet swap">
      <div className="sheet-body">
        <div className="scan" aria-hidden="true" />
        <p className="still">Reading…</p>
        <h1 ref={heading} tabIndex={-1}>
          Reading {host ?? "what you added"}
        </h1>
        <p className="muted">
          An AI model looks for facts that can save you time. This can take a minute. What it finds
          is only a suggestion: you choose every answer yourself.
        </p>
        <p className="muted">
          Waiting for {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </p>
        {/* Said once, so a screen reader is not read a clock. */}
        <p className="muted" role="status">
          {seconds >= 20
            ? "This is taking longer than usual. You can skip and answer the questions yourself."
            : ""}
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
        <Button variant="secondary" onClick={onSkip}>
          Skip, just ask me
        </Button>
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
                <blockquote className="keel-found-quote">
                  <mark>“{hint.quote}”</mark>
                </blockquote>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="actions">
        <Button variant="primary" onClick={onContinue}>
          Go to the questions
        </Button>
      </div>
    </section>
  );
}

/** Why nothing was suggested, and what to do about it. */
export function Notice({
  note,
  value,
  link,
  onContinue,
  onAdd,
  onTryLink,
}: {
  note: string;
  value: Material;
  /** The link that was given, if any: it is what could not be read. */
  link: string;
  onContinue: () => void;
  onAdd: (value: Material) => void;
  /** Back to the start with the link field ready for another address. */
  onTryLink: () => void;
}) {
  const heading = useHeadingFocus();
  const [adding, setAdding] = useState(false);
  // When reading itself is off, adding more for it to read would end the same way.
  const off = note.startsWith("We can’t read pages right now");
  // "We read it, but…" and "We took no suggestions" are results; everything else is a failure.
  const unread = !/^We (read|took no)/.test(note);
  const title = !unread
    ? "No suggestions this time"
    : link
      ? "We could not read this page."
      : "We could not read that.";
  return (
    <section className="sheet keel-sheet keel-state swap">
      <div className="sheet-body">
        <h1 ref={heading} tabIndex={-1} className="keel-question">
          <VerdictMark verdict={unread ? "cannot-tell" : "does-not-apply"} />
          <span>{title}</span>
        </h1>
        {link && <p className="keel-linkecho">{link}</p>}
        <p className="notice">{note}</p>
        <p className="muted">
          {off
            ? "Answer the questions. You choose every answer yourself anyway."
            : "Your result does not depend on this."}
        </p>
      </div>
      <div className="actions keel-state-actions">
        {!off && (
          <>
            <button type="button" className="keel-btn keel-btn--primary" onClick={onTryLink}>
              Try another link
            </button>
            <button
              type="button"
              className="keel-btn keel-btn--secondary"
              onClick={() => setAdding(true)}
            >
              Describe the tool instead
            </button>
          </>
        )}
        <button
          type="button"
          className={`keel-btn ${off ? "keel-btn--primary" : "keel-btn--ghost"}`}
          onClick={onContinue}
        >
          Ask me the questions
        </button>
      </div>
      <Describe open={adding} value={value} onClose={() => setAdding(false)} onSave={onAdd} />
    </section>
  );
}
