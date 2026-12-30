"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Btn, Field } from "../../../brightline/ui";
import { problemText } from "../../../lib/inventory";
import { startToolCheck } from "../../../lib/start-tool-check";

/** Adds a tool to the list and starts the check for it, so the saved result lands under it. */
export function AddTool({ full }: { full: boolean }) {
  const router = useRouter();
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
        document.getElementById("add-tool-name")?.focus();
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
    <section className="tool-add" aria-labelledby="add">
      <h2 id="add">Add a tool</h2>
      {full ? (
        <p>Your list is full. Remove a tool before adding another.</p>
      ) : (
        <form className="tool-form" onSubmit={submit} noValidate>
          <Field
            label="Tool name"
            id="add-tool-name"
            name="name"
            required
            maxLength={80}
            autoComplete="off"
            fault={problem}
          />
          <Field
            label="Link or short description (optional)"
            name="source"
            maxLength={500}
            autoComplete="off"
            placeholder="https://… or what the tool does"
            hint="The check opens with this tool filled in. When you save the report it joins the tool."
          />
          <Btn kind="main" type="submit" busy={busy}>
            Add and check this tool
          </Btn>
        </form>
      )}
    </section>
  );
}
