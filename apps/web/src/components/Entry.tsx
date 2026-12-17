"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "./Alert";
import { fileProblem, type Material } from "./Describe";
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

const MODES = ["Link", "File", "Describe"] as const;
type Mode = (typeof MODES)[number];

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
  // What is added on the last step: a link, a file or a few words.
  const [mode, setMode] = useState<Mode>("Link");

  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  useEffect(() => {
    if (moved.current) input.current?.focus({ preventScroll: true });
  }, [step]);

  // Which way the last move went, so the next step slides in from that side.
  const [back, setBack] = useState(false);
  const go = (next: number) => {
    moved.current = true;
    setBack(next < step);
    setProblem("");
    setStep(next);
  };

  const start = (page: string, added: Material) =>
    onStart({
      tool: names.tool.trim(),
      company: names.company.trim(),
      link: page,
      description: added.description.trim(),
      file: added.file,
    });
  const skip = () => start("", { description: "" });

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
    start(link.trim(), material);
  }

  const filled: Record<Mode, boolean> = {
    Link: !!link.trim(),
    File: !!material.file,
    Describe: !!material.description.trim(),
  };

  function take(chosen: File | undefined) {
    if (!chosen) return;
    const wrong = fileProblem(chosen);
    setProblem(wrong);
    if (wrong) return setAttempt(attempt + 1);
    setMaterial({ ...material, file: chosen });
  }
  const [title, label, placeholder] = [
    ["Check your AI tool", "Tool name", "Name your AI tool"],
    ["Who is checking it?", "Company name", "Your company name"],
    [
      `Anything to read about ${names.tool.trim()}?`,
      "Product page (optional)",
      "Link to its public page",
    ],
  ][step]!;
  const at = STEPS[step]!;

  return (
    <>
      <div className="entry">
        {/* The ring draws itself, then the name comes out of it. */}
        <p className="entry-brand">
          <Logo large />
          <span>Keel</span>
        </p>
        <h1
          key={`title-${step}`}
          className={back ? "swap back" : "swap"}
          ref={heading}
          tabIndex={-1}
        >
          {title}
        </h1>
        <form key={step} className={back ? "swap back" : "swap"} onSubmit={submit} noValidate>
          <div className="entry-row">
            {at === "material" ? (
              <div className="modes" role="group" aria-label="What to add (optional)">
                {MODES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={mode === name}
                    data-filled={filled[name] || undefined}
                    onClick={() => {
                      setProblem("");
                      setMode(name);
                    }}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : (
              <label className="entry-label" htmlFor="entry-field">
                {label}
              </label>
            )}
          </div>
          <div className="one">
            {at === "material" && mode === "File" ? (
              <label
                className="pick"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  take(event.dataTransfer.files[0]);
                }}
              >
                <span>{material.file?.name ?? "Choose a PDF or Word file, up to 2 MB"}</span>
                <input
                  type="file"
                  className="sr-only"
                  id="entry-field"
                  aria-label="Choose a PDF or Word file"
                  aria-describedby={problem ? "entry-error" : undefined}
                  accept=".pdf,.docx"
                  onChange={(event) => take(event.target.files?.[0])}
                />
              </label>
            ) : (
              <input
                key={at === "material" ? mode : at}
                ref={input}
                type={at === "material" && mode === "Link" ? "url" : "text"}
                id="entry-field"
                placeholder={
                  at === "material" && mode === "Describe" ? "What does the tool do?" : placeholder
                }
                aria-label={
                  at !== "material"
                    ? undefined
                    : mode === "Link"
                      ? "Product page (optional)"
                      : "Say what the tool does"
                }
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? "entry-error" : undefined}
                autoComplete="off"
                maxLength={at !== "material" ? 80 : mode === "Link" ? 300 : 2000}
                value={
                  at !== "material" ? names[at] : mode === "Link" ? link : material.description
                }
                onChange={(event) => {
                  const { value } = event.target;
                  if (at === "material")
                    return mode === "Link"
                      ? setLink(value)
                      : setMaterial({ ...material, description: value });
                  setNames({ ...names, [at]: value });
                  // A filled field stops being wrong as soon as it is filled.
                  if (value.trim()) setProblem("");
                }}
              />
            )}
            <button
              type="submit"
              className={at === "material" ? "go ring-go" : "go"}
              aria-label={at === "material" ? "Start" : "Continue"}
              disabled={!ready}
            >
              {at === "material" ? <Logo /> : <span aria-hidden="true">→</span>}
            </button>
          </div>
          {problem && (
            <div key={attempt}>
              <Alert id="entry-error">{problem}</Alert>
            </div>
          )}
          {at === "material" && (
            <button type="button" className="secondary" disabled={!ready} onClick={skip}>
              Skip this step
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
      </div>
      <p className="fine entry-legal">
        AI-generated indicative assessment. Not legal advice. Invented details only. What you add is
        read by AI.
      </p>
    </>
  );
}
