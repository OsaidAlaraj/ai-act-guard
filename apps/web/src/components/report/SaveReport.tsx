"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { attachedTool, checkId, forgetAttachedTool } from "../../lib/check-id";
import type { Flow } from "../../lib/flow";
import { Button } from "../keel/Button";

import "../../app/keel-account.css";

interface Status {
  open: boolean;
  email: string | null;
}

type Panel = "none" | "save" | "pdf";
type Outcome =
  | { kind: "none" }
  | { kind: "emailed"; email: string }
  | { kind: "saved" }
  | { kind: "failed"; text: string };

const DECLINED = "aag-no-account";
/** The answers of a report opened from the account: already saved until one of them changes. */
const HELD = "aag-saved";
const held = (flow: Flow) => {
  try {
    return sessionStorage.getItem(HELD) === JSON.stringify(flow.answers);
  } catch {
    return false;
  }
};
/** Said no for this check only: a new check is offered saving again. */
const read = () => {
  try {
    return sessionStorage.getItem(DECLINED) === checkId();
  } catch {
    return false;
  }
};

/**
 * The offer to keep a report: asked once, after the report is shown, never in front of it. The PDF
 * asks for an address too, and always offers to go on without one.
 */
export function useSaveReport(flow: Flow, download: () => void) {
  const [status, setStatus] = useState<Status>();
  const [loaded, setLoaded] = useState(false);
  const [waitingPdf, setWaitingPdf] = useState(false);
  const [panel, setPanel] = useState<Panel>("none");
  const [declined, setDeclined] = useState(false);
  const [kept, setKept] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ kind: "none" });
  const [busy, setBusy] = useState(false);
  const field = useId();
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // A changed answer is a different report: what was said about the last one no longer holds.
  useEffect(() => {
    setOutcome({ kind: "none" });
    setDeclined(read());
    setKept(held(flow));
  }, [flow]);

  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/account/status", { signal: abort.signal })
      .then((r) => (r.ok ? (r.json() as Promise<Status>) : undefined))
      .then(setStatus, () => undefined)
      .finally(() => {
        if (!abort.signal.aborted) setLoaded(true);
      });
    return () => abort.abort();
  }, []);

  // A PDF asked for before the status arrived waits for it, then asks or downloads as the status
  // says. Without this the PDF went out before the address question could be asked.
  useEffect(() => {
    if (!loaded || !waitingPdf) return;
    setWaitingPdf(false);
    if (asksFirst) setPanel("pdf");
    else download();
    // `download` is the caller's handler; only a finished status load should trigger this.
  }, [loaded, waitingPdf]);

  // Each step replaces the last, so focus follows: the field when the form opens, the message or
  // the card otherwise. Without this, keyboard focus falls back to the top of the page.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (panel !== "none") document.getElementById(field)?.focus();
    else box.current?.focus();
  }, [panel, outcome.kind, declined, field]);

  const open = status?.open === true;
  const signedIn = open && status?.email != null;
  /** Whether the Download button should ask for an address first. */
  const asksFirst = open && !signedIn && outcome.kind === "none" && !declined && !kept;

  async function save(email?: string): Promise<boolean> {
    setBusy(true);
    try {
      const send = (toolId?: string) =>
        fetch("/api/account/save", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...flow,
            check: checkId(),
            ...(email ? { email } : {}),
            ...(toolId ? { toolId } : {}),
          }),
        });
      const toolId = attachedTool(flow.tool);
      let response = await send(toolId);
      // The tool was removed since: the check is filed by its name instead.
      if (response.status === 404 && toolId) {
        forgetAttachedTool();
        response = await send();
      }
      const body = (await response.json().catch(() => ({}))) as {
        emailed?: boolean;
        signedIn?: boolean;
      };
      if (response.status === 409) {
        setOutcome({ kind: "failed", text: "Your account is full. Delete a saved report first." });
        return false;
      }
      if (!response.ok) {
        setOutcome({ kind: "failed", text: "We could not save it. Try again in a moment." });
        return false;
      }
      setOutcome(
        body.signedIn
          ? { kind: "saved" }
          : email && body.emailed
            ? { kind: "emailed", email }
            : email
              ? { kind: "failed", text: "We could not send the link. Try again in a moment." }
              : { kind: "saved" },
      );
      return true;
    } catch {
      setOutcome({ kind: "failed", text: "We could not save it. Try again in a moment." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    await save(email);
    setPanel("none");
    if (panel === "pdf") download();
  }

  function decline() {
    setDeclined(true);
    try {
      sessionStorage.setItem(DECLINED, checkId());
    } catch {
      // Storage blocked: the offer comes back on a reload.
    }
  }

  const form = (
    <form className="keel-account-form" onSubmit={submit} aria-label="Your email">
      <label htmlFor={field}>
        {panel === "pdf"
          ? "Your email, so we can keep this report for you"
          : "Your email, to open your reports later"}
      </label>
      <div className="keel-account-row">
        <input
          id={field}
          name="email"
          type="email"
          required
          autoComplete="email"
          maxLength={200}
          placeholder="you@company.eu"
        />
        <Button variant="primary" type="submit" aria-disabled={busy} aria-busy={busy}>
          {panel === "pdf" ? "Save and download" : "Save to my account"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setPanel("none");
            if (panel === "pdf") {
              decline();
              download();
            }
          }}
        >
          {panel === "pdf" ? "Just download" : "Cancel"}
        </Button>
      </div>
      <p className="keel-muted">
        We use it to send you one sign-in link and to keep your reports. See the{" "}
        <Link href="/privacy">privacy policy</Link>. You can delete everything from your account.
      </p>
    </form>
  );

  let node: ReactNode = null;
  if (outcome.kind === "emailed") {
    node = (
      <p className="keel-account-card" role="status">
        We sent a sign-in link to <b>{outcome.email}</b>. Open it to save this report and see your
        reports.
      </p>
    );
  } else if (outcome.kind === "saved") {
    node = (
      <p className="keel-account-card" role="status">
        Saved to your account. <Link href="/account/tools">See your tools</Link> ·{" "}
        <Link href="/account">See your reports</Link>
      </p>
    );
  } else if (panel !== "none") {
    node = <div className="keel-account-card">{form}</div>;
  } else if (open && !declined && !kept) {
    node = (
      <div className="keel-account-card">
        {outcome.kind === "failed" && (
          <p className="error" role="alert">
            {outcome.text}
          </p>
        )}
        <p>
          <b>Keep this report?</b>{" "}
          <span className="keel-muted">
            {signedIn
              ? `Save it to the account of ${status?.email}.`
              : "Save it to an account to find it again, or carry on without one."}
          </span>
        </p>
        <div className="keel-account-row">
          <Button
            variant="secondary"
            aria-disabled={busy}
            onClick={() => {
              if (busy) return;
              if (signedIn) void save();
              else setPanel("save");
            }}
          >
            {signedIn ? "Save this report" : "Save to my account"}
          </Button>
          <Button variant="secondary" onClick={decline}>
            {signedIn ? "Not now" : "Continue without an account"}
          </Button>
        </div>
      </div>
    );
  }

  return {
    // Always mounted, so a message that appears is announced.
    node: (
      <div ref={box} tabIndex={-1} aria-live="polite" className="keel-account-live">
        {node}
      </div>
    ),
    /** Call from the Download button: true when the form took over and will download itself. */
    intercept: () => {
      if (!loaded) {
        setWaitingPdf(true);
        return true;
      }
      if (!asksFirst) return false;
      setPanel("pdf");
      return true;
    },
  };
}
