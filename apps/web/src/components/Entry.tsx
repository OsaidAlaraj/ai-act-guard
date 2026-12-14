"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type FormEvent } from "react";

export interface EntryValues {
  readonly company: string;
  readonly tool: string;
  readonly link: string;
}

const EXAMPLE = [
  [
    "applies",
    "● Applies",
    "AI literacy · Article 4",
    "Take measures to help the staff who run the tool build AI literacy.",
  ],
  [
    "does-not-apply",
    "○ Does not apply",
    "Telling people they talk to AI · Article 50(1)",
    "That duty is the provider’s. Ask your vendor how it is shown.",
  ],
  [
    "cannot-tell",
    "◐ Can’t tell yet",
    "AI-written text you publish · Article 50(4)",
    "Depends on whether you publish its text to inform the public, and on how it is reviewed.",
  ],
] as const;

interface Props {
  onStart: (values: EntryValues) => void;
  /** True when the person came back here, so focus must not be lost. */
  returned: boolean;
}

export function Entry({ onStart, returned }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  const [error, setError] = useState("");
  const still = useReducedMotion();
  const rise = (delay: number) => ({
    initial: { y: still ? 0 : 24 },
    animate: { y: 0 },
    transition: { delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const values = { company: read("company"), tool: read("tool"), link: read("link") };
    if (!values.company || !values.tool) return setError("Enter a company name and a tool name.");
    onStart(values);
  }

  return (
    <div className="entry">
      <m.h1 ref={heading} tabIndex={-1} {...rise(0)}>
        Which AI Act rules apply to your AI tool?
      </m.h1>
      <p className="muted">
        A few plain questions. You get each rule that applies, why, and where the law says it.
      </p>
      <m.form onSubmit={submit} noValidate {...rise(0.1)}>
        <div className="sentence">
          <p>
            We are{" "}
            <input
              name="company"
              aria-label="Company name"
              placeholder="your company"
              autoComplete="off"
              maxLength={80}
            />
          </p>
          <p>
            and we want to check{" "}
            <input
              name="tool"
              aria-label="Tool name"
              placeholder="this tool"
              autoComplete="off"
              maxLength={80}
            />
          </p>
        </div>
        <label className="link-field">
          Public product page (optional)
          <input type="url" name="link" autoComplete="off" maxLength={300} />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="primary">
          Start <span aria-hidden="true">→</span>
        </button>
        <p className="fine">
          Invented details only. Nothing you type leaves your browser in this version, and the
          product page is not read yet.
        </p>
      </m.form>
      <m.section className="example" aria-label="Example result" {...rise(0.25)}>
        <p className="label">What you get · Support Assistant · Northstar Support Ltd · deployer</p>
        <ul>
          {EXAMPLE.map(([verdict, word, title, reason]) => (
            <li key={title}>
              <p className="verdict" data-verdict={verdict}>
                {word}
              </p>
              <strong>{title}</strong>
              {reason}
            </li>
          ))}
        </ul>
      </m.section>
    </div>
  );
}
