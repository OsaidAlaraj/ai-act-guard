"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "../../../components/keel/Button";
import { problemText } from "../../../lib/inventory";
import { startToolCheck } from "../../../lib/start-tool-check";

/** Adds a tool to the list and starts the check for it, so the saved result lands under it. */
export function AddTool({ full }: { full: boolean }) {
  const router = useRouter();
  const name = useId();
  const source = useId();
  const note = useId();
  const nameField = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setProblem(undefined);
    try {
      const response = await fetch("/api/account/tools", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: data.get("name"), source: data.get("source") }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        id?: string;
        name?: string;
        source?: string;
        problem?: string;
        reason?: string;
      };
      if (response.status === 401) {
        router.refresh();
        return;
      }
      if (!response.ok || !body.id) {
        setProblem(problemText(body.problem ?? body.reason));
        nameField.current?.focus();
        return;
      }
      if (!startToolCheck({ id: body.id, name: body.name ?? "", source: body.source ?? "" })) {
        // The browser keeps no site data: the tool is on the list, the check starts unattached.
        router.refresh();
        return;
      }
      router.push("/check");
    } catch {
      setProblem(problemText(undefined));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="keel-account-card keel-tool-add" onSubmit={submit} aria-label="Add a tool">
      <h2>Add a tool</h2>
      {full ? (
        <p>Your list is full. Remove a tool before adding another.</p>
      ) : (
        <>
          <div className="keel-field">
            <label htmlFor={name}>Tool name</label>
            <input
              ref={nameField}
              id={name}
              name="name"
              required
              maxLength={80}
              autoComplete="off"
              aria-invalid={problem ? true : undefined}
              aria-describedby={problem ? note : undefined}
            />
          </div>
          <div className="keel-field">
            <label htmlFor={source}>Link or short description</label>
            <input
              id={source}
              name="source"
              maxLength={500}
              autoComplete="off"
              placeholder="https://… or what the tool does"
            />
          </div>
          {problem && (
            <p id={note} className="error" role="alert">
              {problem}
            </p>
          )}
          <div className="keel-account-row">
            <Button variant="primary" type="submit" aria-disabled={busy} aria-busy={busy}>
              Add and check this tool
            </Button>
          </div>
          <p className="keel-muted">
            The check opens with this tool filled in. When you save the report it joins the tool.
          </p>
        </>
      )}
    </form>
  );
}
