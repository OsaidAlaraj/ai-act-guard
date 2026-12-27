"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "./Alert";
import { fileProblem, type Material } from "./Describe";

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

const MODES = ["Link", "File", "Describe"] as const;
type Mode = (typeof MODES)[number];

/** The start: the link comes first; the two names and the button sit on the same screen. */
export function Entry({ onStart, initial, returned, ready }: Props) {
  const [names, setNames] = useState({ tool: initial.tool, company: initial.company });
  const [link, setLink] = useState(initial.link);
  const [problem, setProblem] = useState("");
  // A new key each attempt, so a repeated error is announced again.
  const [attempt, setAttempt] = useState(0);
  const [material, setMaterial] = useState<Material>({
    description: initial.description,
    file: initial.file,
  });
  // What is added: a link, a file or a few words. A description is the way in for a tool with no page.
  const [mode, setMode] = useState<Mode>(
    !initial.link && initial.description
      ? "Describe"
      : !initial.link && initial.file
        ? "File"
        : "Link",
  );

  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const tool = useRef<HTMLInputElement>(null);
  const company = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const missing = !names.tool.trim() ? "tool" : !names.company.trim() ? "company" : "";
    if (missing) {
      setProblem(`Enter a ${missing} name.`);
      setAttempt(attempt + 1);
      (missing === "tool" ? tool : company).current?.focus();
      return;
    }
    // Only what the chosen way carries goes on: a link, a file, or the person's own words.
    onStart({
      tool: names.tool.trim(),
      company: names.company.trim(),
      link: mode === "Link" ? link.trim() : "",
      description: mode === "Describe" ? material.description.trim() : "",
      file: mode === "File" ? material.file : undefined,
    });
  }

  function take(chosen: File | undefined) {
    if (!chosen) return;
    const wrong = fileProblem(chosen);
    setProblem(wrong);
    if (wrong) return setAttempt(attempt + 1);
    setMaterial({ ...material, file: chosen });
  }

  const filled: Record<Mode, boolean> = {
    Link: !!link.trim(),
    File: !!material.file,
    Describe: !!material.description.trim(),
  };
  const labels: Record<Mode, string> = {
    Link: "Link to the tool page",
    File: "A PDF or Word file about the tool",
    Describe: "What does the tool do?",
  };

  return (
    <div className="keel-entry">
      <h1 ref={heading} tabIndex={-1} className="keel-headline keel-entry-title">
        Paste a link to the AI tool you use.
      </h1>
      <p className="keel-sub">
        We read the public page, ask a few questions, and show which EU AI Act rules apply to it. No
        page yet? Choose Describe.
      </p>
      <form onSubmit={submit} noValidate>
        <div className="keel-modes" role="group" aria-label="What to add (optional)">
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
        {mode === "File" ? (
          <label
            className="keel-pick"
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
              aria-label="Choose a PDF or Word file"
              aria-describedby={problem ? "entry-error" : undefined}
              accept=".pdf,.docx"
              onChange={(event) => take(event.target.files?.[0])}
            />
          </label>
        ) : (
          <div className="keel-field keel-field--lead">
            <label htmlFor="entry-material">{labels[mode]}</label>
            <input
              key={mode}
              ref={field}
              id="entry-material"
              type={mode === "Link" ? "url" : "text"}
              placeholder={mode === "Link" ? "https://" : "A few words"}
              autoComplete="off"
              maxLength={mode === "Link" ? 300 : 2000}
              value={mode === "Link" ? link : material.description}
              onChange={(event) =>
                mode === "Link"
                  ? setLink(event.target.value)
                  : setMaterial({ ...material, description: event.target.value })
              }
            />
          </div>
        )}
        <div className="keel-pair">
          <div className="keel-field">
            <label htmlFor="entry-tool">Tool name</label>
            <input
              ref={tool}
              id="entry-tool"
              type="text"
              autoComplete="off"
              maxLength={80}
              aria-invalid={problem.includes("tool") || undefined}
              aria-describedby={problem.includes("tool") ? "entry-error" : undefined}
              value={names.tool}
              onChange={(event) => {
                setNames({ ...names, tool: event.target.value });
                if (event.target.value.trim()) setProblem("");
              }}
            />
            {problem.includes("tool") && (
              <Alert key={attempt} id="entry-error">
                {problem}
              </Alert>
            )}
          </div>
          <div className="keel-field">
            <label htmlFor="entry-company">Company name</label>
            <input
              ref={company}
              id="entry-company"
              type="text"
              autoComplete="off"
              maxLength={80}
              aria-invalid={problem.includes("company") || undefined}
              aria-describedby={problem.includes("company") ? "entry-error" : undefined}
              value={names.company}
              onChange={(event) => {
                setNames({ ...names, company: event.target.value });
                if (event.target.value.trim()) setProblem("");
              }}
            />
            {problem.includes("company") && (
              <Alert key={attempt} id="entry-error">
                {problem}
              </Alert>
            )}
          </div>
        </div>
        {problem && !problem.includes("tool") && !problem.includes("company") && (
          <div key={attempt}>
            <Alert id="entry-error">{problem}</Alert>
          </div>
        )}
        <div className="keel-entry-go">
          <button type="submit" className="keel-btn keel-btn--primary" disabled={!ready}>
            Check this tool
          </button>
        </div>
      </form>
      <p className="keel-fine">
        AI-generated indicative assessment. Not legal advice. Invented details only. What you add is
        read by AI.
      </p>
      <details className="keel-fine keel-details">
        <summary>How your details are used</summary>
        <p>
          A link, file or description you add is sent to our server and may be read by an outside AI
          provider (currently Google Gemini). While you answer, your answers are held in this
          browser tab. When you reach a result, we save it on our server: your answers, the company
          and tool names, the link and short quotes from what you gave us. Our experts can read it.
          If the result needs an expert&rsquo;s check, it also goes into their queue. Making the PDF
          sends your answers to our server too. An expert may use AI to summarise your case.
        </p>
        <p>
          Read the <a href="/privacy">privacy page</a> and the <a href="/terms">terms of use</a>.
        </p>
      </details>
    </div>
  );
}
