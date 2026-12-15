"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "./Alert";
import { Describe, type Material } from "./Describe";

export interface EntryValues extends Material {
  readonly company: string;
  readonly tool: string;
  readonly link: string;
}

interface Props {
  onStart: (values: EntryValues) => void;
  /** What was filled in before, when the person came back. */
  initial: EntryValues;
  /** True when the person came back here, so focus must not be lost. */
  returned: boolean;
  /** False until the page's script runs: a native submit would send the values to the server. */
  ready: boolean;
}

/** The corners of a pentagon, for the chart drawn behind the heading. */
const corners = (...radii: number[]) =>
  [0, 1, 2, 3, 4]
    .map((i) => {
      const r = radii[i % radii.length]!;
      const a = (i / 5) * 2 * Math.PI - Math.PI / 2;
      return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
    })
    .join(" ");

export function Entry({ onStart, initial, returned, ready }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  const [missing, setMissing] = useState<readonly ("company" | "tool")[]>([]);
  // A new key each attempt, so a repeated error is announced again.
  const [attempt, setAttempt] = useState(0);
  const [material, setMaterial] = useState<Material>({
    description: initial.description,
    file: initial.file,
  });
  const [adding, setAdding] = useState(false);

  const field = (name: "company" | "tool", label: string, placeholder: string) => (
    <label className="field">
      <input
        name={name}
        defaultValue={initial[name]}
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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const values = { company: read("company"), tool: read("tool"), link: read("link") };
    const empty = (["company", "tool"] as const).filter((name) => !values[name]);
    setMissing(empty);
    setAttempt(attempt + 1);
    if (empty[0]) {
      event.currentTarget.querySelector<HTMLInputElement>(`[name=${empty[0]}]`)?.focus();
      return;
    }
    onStart({ ...values, description: material.description, file: material.file });
  }

  const added = material.file?.name ?? (material.description && "your description");

  return (
    <div className="entry">
      <svg className="backdrop" viewBox="-110 -110 220 220" aria-hidden="true">
        {[100, 74, 48, 22].map((r) => (
          <polygon key={r} points={corners(r)} />
        ))}
        <polygon className="backdrop-shape" points={corners(86, 62, 94, 70, 56)} />
      </svg>
      <h1 ref={heading} tabIndex={-1}>
        Which AI Act rules apply to your AI tool?
      </h1>
      <p className="muted">Plain questions. A clear answer, with where the law says it.</p>
      <form onSubmit={submit} noValidate>
        <div className="sentence">
          <p>We are {field("company", "Company name", "your company")}</p>
          <p>and we want to check {field("tool", "Tool name", "this tool")}</p>
        </div>
        {missing.length > 0 && (
          <div key={attempt}>
            <Alert id="entry-error">
              Enter a {missing.map((name) => `${name} name`).join(" and a ")}.
            </Alert>
          </div>
        )}
        <label className="link-field">
          Product page, if it is public
          <input
            type="url"
            name="link"
            defaultValue={initial.link}
            placeholder="https://"
            autoComplete="off"
            maxLength={300}
          />
        </label>
        <button type="button" className="attach" onClick={() => setAdding(true)}>
          {added ? `Added: ${added}. Change` : "Not public? Add a file or describe it"}
        </button>
        <button type="submit" className="primary big" disabled={!ready}>
          Start <span aria-hidden="true">→</span>
        </button>
      </form>
      <details className="fine">
        <summary>Invented details only. How your details are used</summary>
        <p>
          A page or description you add is sent to this app’s server and read by an AI model. Your
          answers stay in your browser, with two exceptions: downloading the PDF sends them to the
          server to make it; and when your result needs an expert’s check, the server stores them as
          soon as the result is shown, with your company and tool name, page address and any quoted
          words, for the expert.
        </p>
      </details>
      <p className="fine">
        AI-generated indicative assessment. Not legal advice. No account. What you add is read by
        AI.
      </p>
      <Describe
        open={adding}
        value={material}
        onClose={() => setAdding(false)}
        onSave={(value) => {
          setMaterial(value);
          setAdding(false);
        }}
      />
    </div>
  );
}
