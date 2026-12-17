"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "./Alert";
import { Describe, type Material } from "./Describe";
import { Logo } from "./Logo";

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

const STEPS = ["tool", "company", "material"] as const;

/** The start page: one field at a time, three steps. */
export function Entry({ onStart, initial, returned, ready }: Props) {
  // Coming back with both names filled in lands on the last step, one step before the questions.
  const [step, setStep] = useState(returned && initial.tool && initial.company ? 2 : 0);
  const [names, setNames] = useState({ tool: initial.tool, company: initial.company });
  const [link, setLink] = useState(initial.link);
  const [problem, setProblem] = useState("");
  // A new key each attempt, so a repeated error is announced again.
  const [attempt, setAttempt] = useState(0);
  const [material, setMaterial] = useState<Material>({
    description: initial.description,
    file: initial.file,
  });
  const [adding, setAdding] = useState(false);

  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  useEffect(() => {
    if (moved.current) input.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (next: number) => {
    moved.current = true;
    setProblem("");
    setStep(next);
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const at = STEPS[step]!;
    if (at !== "material") {
      if (!names[at].trim()) {
        setProblem(`Enter a ${at} name.`);
        setAttempt(attempt + 1);
        input.current?.focus();
        return;
      }
      return go(step + 1);
    }
    onStart({
      tool: names.tool.trim(),
      company: names.company.trim(),
      link: link.trim(),
      description: material.description,
      file: material.file,
    });
  }

  const added = material.file?.name ?? (material.description && "your description");
  const [title, label, placeholder] = [
    ["Which rules apply to your AI tool?", "Tool name", "Name your AI tool"],
    ["Who is checking it?", "Company name", "Your company name"],
    [
      `Anything to read about ${names.tool.trim()}?`,
      "Product page (optional)",
      "Link to its public page",
    ],
  ][step]!;
  const at = STEPS[step]!;

  return (
    <div className="entry">
      <Logo large />
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <form onSubmit={submit} noValidate>
        <label className="entry-label" htmlFor="entry-field">
          {label}
        </label>
        <div className="one">
          <input
            key={at}
            ref={input}
            type={at === "material" ? "url" : "text"}
            id="entry-field"
            placeholder={placeholder}
            aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? "entry-error" : undefined}
            autoComplete="off"
            maxLength={at === "material" ? 300 : 80}
            value={at === "material" ? link : names[at]}
            onChange={(event) => {
              const { value } = event.target;
              if (at === "material") return setLink(value);
              setNames({ ...names, [at]: value });
              // A filled field stops being wrong as soon as it is filled.
              if (value.trim()) setProblem("");
            }}
          />
          <button
            type="submit"
            className="go"
            aria-label={at === "material" ? "Start" : "Continue"}
            disabled={!ready}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
        {problem && (
          <div key={attempt}>
            <Alert id="entry-error">{problem}</Alert>
          </div>
        )}
        {at === "material" && (
          <button type="button" className="attach" onClick={() => setAdding(true)}>
            {added ? `Added: ${added}. Change` : "Not public? Add a file or describe it"}
          </button>
        )}
      </form>
      <div className="steps">
        <p aria-hidden="true">
          {STEPS.map((name, i) => (
            <i key={name} data-on={i <= step || undefined} />
          ))}
        </p>
        <span role="status">Step {step + 1} of 3</span>
        {step > 0 && (
          <button type="button" className="quiet" onClick={() => go(step - 1)}>
            ← Back
          </button>
        )}
      </div>
      {at === "material" && (
        <details className="fine">
          <summary>How your details are used</summary>
          <p>
            A page or description you add is sent to this app’s server and read by an AI model. Your
            answers stay in your browser, with these exceptions: downloading the PDF sends them to
            the server to make it; and as soon as a result is shown, the server keeps a record of it
            in a log the experts can read, with your answers, company and tool name and page
            address. When the result needs an expert’s check, it also goes to their queue with any
            quoted words.
          </p>
        </details>
      )}
      <p className="fine">
        AI-generated indicative assessment. Not legal advice. Invented details only. What you add is
        read by AI.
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
