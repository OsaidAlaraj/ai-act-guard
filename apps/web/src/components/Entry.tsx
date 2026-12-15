"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, type FormEvent } from "react";

export interface EntryValues {
  readonly company: string;
  readonly tool: string;
  readonly link: string;
  readonly description: string;
  readonly file?: File | undefined;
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

/** The server applies the same limit. */
const MAX_FILE_BYTES = 2_000_000;

interface Props {
  onStart: (values: EntryValues) => void;
  /** True when the person came back here, so focus must not be lost. */
  returned: boolean;
  /** False until the page's script runs: a native submit would send the values to the server. */
  ready: boolean;
}

export function Entry({ onStart, returned, ready }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  const [missing, setMissing] = useState<readonly ("company" | "tool")[]>([]);
  // A new key each attempt, so a repeated error is announced again.
  const [attempt, setAttempt] = useState(0);
  const still = useReducedMotion();
  const [tooBig, setTooBig] = useState(false);
  const field = (name: "company" | "tool", label: string, placeholder: string) => (
    <label className="field">
      <input
        name={name}
        aria-invalid={missing.includes(name) || undefined}
        aria-describedby={missing.includes(name) ? "entry-error" : undefined}
        placeholder={placeholder}
        autoComplete="off"
        maxLength={80}
        onChange={(event) => {
          // A filled field stops being wrong as soon as it is filled.
          if (event.target.value.trim()) setMissing((now) => now.filter((m) => m !== name));
        }}
      />
      <small>{label}</small>
    </label>
  );
  const rise = (delay: number) => ({
    initial: { y: still ? 0 : 24 },
    animate: { y: 0 },
    transition: { delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const values = {
      company: read("company"),
      tool: read("tool"),
      link: read("link"),
      description: read("description"),
    };
    const chosen = form.get("file");
    // An empty file is still a choice: it is sent, and the server says it cannot be read.
    const file = chosen instanceof File && chosen.name ? chosen : undefined;
    if (file && file.size > MAX_FILE_BYTES) return setTooBig(true);
    setTooBig(false);
    const empty = (["company", "tool"] as const).filter((name) => !values[name]);
    setMissing(empty);
    setAttempt(attempt + 1);
    if (empty[0]) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name=${empty[0]}]`)?.focus();
      return;
    }
    onStart({ ...values, file });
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
          <p>We are {field("company", "Company name", "your company")}</p>
          <p>and we want to check {field("tool", "Tool name", "this tool")}</p>
        </div>
        <label className="link-field">
          Public product page (optional)
          <input type="url" name="link" autoComplete="off" maxLength={300} />
        </label>
        <details className="describe">
          <summary>Not public yet? Describe it instead</summary>
          <textarea name="description" aria-label="Description of the tool" maxLength={2000} />
          <label className="file-field">
            Or attach a document (PDF or Word, up to 2 MB)
            <input type="file" name="file" accept=".pdf,.docx" />
          </label>
        </details>
        {tooBig && (
          <p className="error" role="alert">
            That file is larger than 2 MB.
          </p>
        )}
        {missing.length > 0 && (
          <p key={attempt} id="entry-error" className="error" role="alert">
            Enter a {missing.map((name) => `${name} name`).join(" and a ")}.
          </p>
        )}
        <button type="submit" className="primary" disabled={!ready}>
          Start <span aria-hidden="true">→</span>
        </button>
        <p className="fine">Invented details only.</p>
        <details className="fine">
          <summary>How your details are used</summary>
          <p>
            A page or description you add is sent to this app’s server and read by an AI model. Your
            answers stay in your browser until you download the PDF; then they are sent to the
            server to make it. If your result needs an expert’s check, they are stored there for the
            expert.
          </p>
        </details>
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
