"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "../../../components/keel/Button";
import { Modal } from "../../../components/Modal";
import { problemText } from "../../../lib/inventory";
import { startToolCheck } from "../../../lib/start-tool-check";

interface Props {
  tool: { id: string; name: string; source: string };
  company: string;
  /** The tool has at least one saved check. */
  checked: boolean;
  /** How many saved checks stay in the saved reports when the tool is removed. */
  kept: number;
}

/** Check again, rename and remove for one tool. Remove asks first and says what stays. */
export function ToolActions({ tool, company, checked, kept }: Props) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"none" | "rename" | "remove">("none");
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const name = useId();
  const source = useId();
  const note = useId();

  async function call(init: RequestInit) {
    setBusy(true);
    setProblem(undefined);
    try {
      const response = await fetch(`/api/account/tools/${encodeURIComponent(tool.id)}`, init);
      if (response.ok) return true;
      if (response.status === 404) {
        // Already gone (another tab): the list is simply refreshed.
        router.refresh();
        return false;
      }
      const body = (await response.json().catch(() => ({}))) as { problem?: string };
      setProblem(problemText(body.problem));
      return false;
    } catch {
      setProblem(problemText(undefined));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const done = await call({
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: data.get("name"), source: data.get("source") }),
    });
    if (done) {
      setDialog("none");
      router.refresh();
    }
  }

  async function remove() {
    if (busy) return;
    // Closed only when it is done (or already gone); otherwise the reason stays in the dialog.
    if (!(await call({ method: "DELETE" }))) return;
    setDialog("none");
    router.refresh();
    // The card is gone: focus goes to the page title, which says what the list now holds.
    setTimeout(() => document.getElementById("tools-title")?.focus(), 100);
  }

  const first = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        variant="primary"
        aria-label={`${checked ? "Check again" : "Check this tool"}, ${tool.name}`}
        onClick={() => {
          if (startToolCheck(tool, company)) router.push("/check");
        }}
      >
        {checked ? "Check again" : "Check this tool"}
      </Button>
      <Button
        variant="secondary"
        aria-label={`Rename ${tool.name}`}
        onClick={() => {
          setProblem(undefined);
          setDialog("rename");
        }}
      >
        Rename
      </Button>
      <Button
        variant="secondary"
        aria-label={`Remove ${tool.name}`}
        onClick={() => {
          setProblem(undefined);
          setDialog("remove");
        }}
      >
        Remove
      </Button>

      <Modal open={dialog === "rename"} title="Rename tool" onClose={() => setDialog("none")}>
        <form className="keel-account-form keel-dialog-form" onSubmit={rename}>
          <div className="keel-field">
            <label htmlFor={name}>Tool name</label>
            <input
              ref={first}
              id={name}
              name="name"
              required
              maxLength={80}
              defaultValue={tool.name}
              autoComplete="off"
              autoFocus
              aria-describedby={problem ? note : undefined}
            />
          </div>
          <div className="keel-field">
            <label htmlFor={source}>Link or short description</label>
            <input
              id={source}
              name="source"
              maxLength={500}
              defaultValue={tool.source}
              autoComplete="off"
            />
          </div>
          {problem && (
            <p id={note} className="error" role="alert">
              {problem}
            </p>
          )}
          <div className="keel-account-row">
            <Button variant="primary" type="submit" aria-disabled={busy}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setDialog("none")}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === "remove"} title="Remove this tool?" onClose={() => setDialog("none")}>
        <div className="keel-dialog-form">
          <p>
            <b>{tool.name}</b> comes off your list.{" "}
            {kept > 0
              ? `Its ${kept} saved ${kept === 1 ? "report stays" : "reports stay"} in your saved reports; delete them there if you want them gone.`
              : "It has no saved reports."}
          </p>
          {problem && (
            <p className="error" role="alert">
              {problem}
            </p>
          )}
          <div className="keel-account-row">
            <Button variant="primary" onClick={() => void remove()} aria-disabled={busy} autoFocus>
              Remove tool
            </Button>
            <Button variant="secondary" onClick={() => setDialog("none")}>
              Keep it
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
