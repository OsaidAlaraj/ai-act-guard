"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "../keel/Button";
import { HELP_COPY } from "../../lib/help";
import { fileProblem } from "./problems";

/** Where a reply form sends its parts. The customer and the expert have their own routes. */
export interface Targets {
  messages: string;
  files: string;
}

const json = { "content-type": "application/json" };

/** One message and one file in a case, from either side. */
export function ReplyForm({
  targets,
  label,
  button,
}: {
  targets: Targets;
  label: string;
  button: string;
}) {
  const router = useRouter();
  const text = useId();
  const file = useId();
  const picked = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");
  const [value, setValue] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const attached = picked.current?.files?.[0];
    if (!value.trim() && !attached) {
      setProblem("Write a message or choose a file.");
      return;
    }
    setBusy(true);
    setProblem("");
    setDone("");
    try {
      if (value.trim()) {
        const sent = await fetch(targets.messages, {
          method: "POST",
          headers: json,
          body: JSON.stringify({ body: value }),
        });
        if (!sent.ok) {
          setProblem(
            sent.status === 409
              ? "This conversation holds as many messages as it can."
              : "The message could not be sent. Try again in a moment.",
          );
          return;
        }
        setValue("");
      }
      if (attached) {
        const sent = await fetch(targets.files, {
          method: "POST",
          headers: {
            "content-type": "application/octet-stream",
            "x-file-name": encodeURIComponent(attached.name),
          },
          body: attached,
        });
        if (!sent.ok) {
          const reason = ((await sent.json().catch(() => ({}))) as { reason?: string }).reason;
          setProblem(fileProblem(reason));
          return;
        }
        if (picked.current) picked.current.value = "";
      }
      setDone("Sent.");
      router.refresh();
    } catch {
      setProblem("The message could not be sent. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="keel-help-form" onSubmit={submit}>
      <label htmlFor={text}>{label}</label>
      <textarea
        id={text}
        rows={4}
        maxLength={4000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <label htmlFor={file}>{HELP_COPY.file}</label>
      <input
        id={file}
        ref={picked}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      />
      <p className="keel-muted">{HELP_COPY.fileHint}</p>
      <p role="status" className="keel-muted">
        {done}
      </p>
      {problem && (
        <p role="alert" className="error">
          {problem}
        </p>
      )}
      <Button variant="primary" type="submit" aria-busy={busy} disabled={busy}>
        {button}
      </Button>
    </form>
  );
}

/** A small button that calls a route and then shows the page again. */
export function CallButton({
  url,
  method,
  body,
  children,
  label,
  secondary = false,
  confirm,
  after,
}: {
  url: string;
  method: "POST" | "DELETE";
  body?: unknown;
  children: string;
  /** What a screen reader says when the visible words are not enough. */
  label?: string;
  secondary?: boolean;
  confirm?: string;
  /** Where to go once it worked; otherwise the page is shown again. */
  after?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [done, setDone] = useState("");
  async function run() {
    if (busy || (confirm && !window.confirm(confirm))) return;
    setBusy(true);
    setProblem("");
    setDone("");
    try {
      const response = await fetch(url, {
        method,
        ...(body === undefined ? {} : { headers: json, body: JSON.stringify(body) }),
      });
      if (!response.ok) {
        setProblem("That did not work. Try again in a moment.");
        return;
      }
      if (after) router.push(after);
      else {
        setDone("Done.");
        router.refresh();
      }
    } catch {
      setProblem("That did not work. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="keel-help-call">
      <Button
        variant={secondary ? "secondary" : "primary"}
        type="button"
        aria-label={label}
        aria-busy={busy}
        disabled={busy}
        onClick={run}
      >
        {children}
      </Button>
      <span role="status" className="keel-muted">
        {done}
      </span>
      {problem && (
        <span role="alert" className="error">
          {problem}
        </span>
      )}
    </span>
  );
}
