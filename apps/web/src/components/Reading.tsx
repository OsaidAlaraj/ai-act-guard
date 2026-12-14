"use client";

import * as m from "motion/react-m";
import { useEffect, useRef } from "react";

interface Props {
  /** The page's host name, or undefined when only a description was given. */
  host: string | undefined;
  onSkip: () => void;
}

export function Reading({ host, onSkip }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  return (
    <m.section
      className="card"
      initial={{ y: 18, scale: 0.97 }}
      animate={{ y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">Before the questions</p>
      <h1 ref={heading} tabIndex={-1}>
        Reading {host ?? "your description"}
      </h1>
      <p className="muted">
        An AI model looks for facts that can save you time. This can take a minute. What it finds is
        only a suggestion: you answer every question yourself.
      </p>
      <div className="progress-line" aria-hidden="true" />
      <div className="actions">
        <button type="button" className="quiet" onClick={onSkip}>
          Skip, just ask me
        </button>
      </div>
    </m.section>
  );
}
