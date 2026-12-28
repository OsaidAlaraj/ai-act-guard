"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { checkId } from "../../lib/check-id";
import type { Flow } from "../../lib/flow";
import { HELP_COPY, HELP_OTHER } from "../../lib/help";
import { Button } from "../keel/Button";
import { fileProblem } from "../help/problems";
import { Modal } from "../Modal";

import "../../app/keel-help.css";

export interface AccountStatus {
  open: boolean;
  email: string | null;
}

/** Whether accounts are open and who is signed in; nothing until the answer arrives. */
export function useAccountStatus(): AccountStatus | undefined {
  const [status, setStatus] = useState<AccountStatus>();
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/account/status", { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<AccountStatus>) : undefined))
      .then(setStatus, () => undefined);
    return () => abort.abort();
  }, []);
  return status;
}

type Outcome =
  | { kind: "none" }
  | { kind: "sent"; id: string; fileProblem?: string | undefined }
  | { kind: "failed"; text: string };

/**
 * "Get help" on one to-do: a request only, no payment. The choices are the report's own to-dos
 * (given by the caller from the same list the report prints) and "Something else".
 */
export function GetHelp({
  flow,
  titles,
  title,
  signedIn,
}: {
  flow: Flow;
  titles: readonly string[];
  title: string;
  signedIn: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(title);
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const sentRef = useRef<HTMLParagraphElement>(null);
  const ids = { choice: useId(), note: useId(), file: useId() };

  // The submit button leaves with the form; focus moves to the confirmation so it is read out.
  useEffect(() => {
    if (outcome.kind === "sent") sentRef.current?.focus();
  }, [outcome.kind]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (choice === HELP_OTHER && !note.trim()) {
      setOutcome({ kind: "failed", text: "Tell us what you need in the note." });
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/help", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          report: JSON.stringify({ ...flow, check: checkId() }),
          documentType: choice,
          note,
        }),
      });
      if (response.status === 409) {
        setOutcome({ kind: "failed", text: HELP_COPY.tooMany });
        return;
      }
      if (!response.ok) {
        setOutcome({ kind: "failed", text: HELP_COPY.failed });
        return;
      }
      const { id } = (await response.json()) as { id: string };
      let problem: string | undefined;
      if (file) {
        const up = await fetch(`/api/help/${id}/files`, {
          method: "POST",
          headers: {
            "content-type": "application/octet-stream",
            "x-file-name": encodeURIComponent(file.name),
          },
          body: file,
        }).catch(() => undefined);
        if (!up?.ok) {
          const reason = ((await up?.json().catch(() => ({}))) as { reason?: string } | undefined)
            ?.reason;
          problem = fileProblem(reason);
        }
      }
      setOutcome({ kind: "sent", id, fileProblem: problem });
    } catch {
      setOutcome({ kind: "failed", text: HELP_COPY.failed });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        type="button"
        aria-label={`${HELP_COPY.button}: ${title}`}
        onClick={() => {
          setOutcome({ kind: "none" });
          // A file chosen before the box was closed is not carried into the next one.
          setFile(undefined);
          setOpen(true);
        }}
      >
        {HELP_COPY.button}
      </Button>
      <Modal open={open} title={HELP_COPY.title} onClose={() => setOpen(false)}>
        {outcome.kind === "sent" ? (
          <div className="keel-help-form">
            <p role="status" tabIndex={-1} ref={sentRef}>
              {HELP_COPY.sent}
            </p>
            {outcome.fileProblem && (
              <p role="alert" className="error">
                {outcome.fileProblem}
              </p>
            )}
            <p>
              <Link href={`/account/help/${outcome.id}`}>Follow it in your dashboard</Link>
            </p>
            <Button variant="primary" type="button" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        ) : !signedIn ? (
          <div className="keel-help-form">
            <p>{HELP_COPY.signedOut}</p>
            <Button variant="primary" type="button" onClick={() => setOpen(false)}>
              Close
            </Button>
          </div>
        ) : (
          <form className="keel-help-form" onSubmit={send}>
            <label htmlFor={ids.choice}>{HELP_COPY.choose}</label>
            <select id={ids.choice} value={choice} onChange={(e) => setChoice(e.target.value)}>
              {[...new Set(titles), HELP_OTHER].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            {/* The list cuts a long to-do short; the whole sentence stands here. */}
            {choice.length > 60 && <p className="keel-muted">{choice}</p>}
            <label htmlFor={ids.note}>
              {choice === HELP_OTHER ? HELP_COPY.noteRequired : HELP_COPY.note}
            </label>
            <textarea
              id={ids.note}
              rows={4}
              maxLength={2000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <label htmlFor={ids.file}>{HELP_COPY.file}</label>
            <input
              id={ids.file}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setFile(e.target.files?.[0])}
            />
            <p className="keel-muted">{HELP_COPY.fileHint}</p>
            <p className="keel-help-terms">{HELP_COPY.terms}</p>
            {outcome.kind === "failed" && (
              <p role="alert" className="error">
                {outcome.text}
              </p>
            )}
            <Button variant="primary" type="submit" aria-busy={busy} disabled={busy}>
              {busy ? HELP_COPY.sending : HELP_COPY.send}
            </Button>
          </form>
        )}
      </Modal>
    </>
  );
}
