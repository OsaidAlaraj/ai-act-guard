"use client";

import * as m from "motion/react-m";
import { useEffect, useRef, useState, type FormEvent } from "react";

export interface EntryValues {
  readonly company: string;
  readonly tool: string;
  readonly link: string;
}

const EXAMPLE = [
  [
    "Applies",
    "●",
    "AI literacy · Article 4",
    "Take measures to help the staff who run the tool build AI literacy.",
  ],
  [
    "Does not apply",
    "○",
    "Telling people they talk to AI · Article 50(1)",
    "That duty is the provider’s. Ask your vendor how it is shown.",
  ],
  [
    "Can’t tell yet",
    "◐",
    "Disclosing AI-written text you publish · Article 50(4)",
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const values = { company: read("company"), tool: read("tool"), link: read("link") };
    if (!values.company || !values.tool) return setError("Enter a company name and a tool name.");
    onStart(values);
  }

  return (
    <div className="columns">
      <div>
        <h1 ref={heading} tabIndex={-1}>
          Find out which AI Act rules apply to one AI tool
        </h1>
        <p>Answer only the questions that change the result, then see each rule with its source.</p>
        <m.form
          layoutId="card"
          className="card"
          onSubmit={submit}
          noValidate
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <label className="field">
            Company name
            <input type="text" name="company" autoComplete="off" maxLength={80} />
          </label>
          <label className="field">
            Tool name
            <input type="text" name="tool" autoComplete="off" maxLength={80} />
          </label>
          <label className="field">
            Public product page (optional)
            <input type="url" name="link" autoComplete="off" maxLength={300} />
          </label>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="primary">
            Start
          </button>
          <p className="muted" style={{ marginTop: 16, marginBottom: 0 }}>
            Invented details only. Nothing you type leaves your browser in this version, and the
            product page is not read yet.
          </p>
        </m.form>
      </div>
      <section className="card" aria-label="Example result">
        <p className="muted">What you get · example with invented data</p>
        <h2>Support Assistant · Northstar Support Ltd</h2>
        <p className="muted">You use it (deployer)</p>
        <ul className="facts">
          {EXAMPLE.map(([verdict, symbol, title, reason]) => (
            <li key={title}>
              <span className="verdict">
                {symbol} {verdict}
              </span>
              <strong>{title}</strong>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
        <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>
          Each verdict links to its evidence and source. Indicative, not legal advice.
        </p>
      </section>
    </div>
  );
}
