"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Btn, Dialog, Field, IconBtn } from "../../../brightline/ui";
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
    // The row is gone: focus goes to the page title, which says what the list now holds.
    setTimeout(() => document.querySelector<HTMLElement>(".top h1")?.focus(), 100);
  }

  return (
    <>
      <div className="acts">
        <Btn
          small
          kind={checked ? "line" : "main"}
          aria-label={`${checked ? "Check again" : "Check this tool"}, ${tool.name}`}
          onClick={() => {
            if (startToolCheck(tool, company)) router.push("/check");
          }}
        >
          {checked ? "Check again" : "Check this tool"}
        </Btn>
        <IconBtn
          icon="pencil"
          tip="Rename"
          about={` ${tool.name}`}
          onClick={() => {
            setProblem(undefined);
            setDialog("rename");
          }}
        />
        <IconBtn
          icon="trash"
          tip="Remove"
          about={` ${tool.name}`}
          onClick={() => {
            setProblem(undefined);
            setDialog("remove");
          }}
        />
      </div>

      <Dialog open={dialog === "rename"} title="Rename tool" onClose={() => setDialog("none")}>
        <form className="tool-form" onSubmit={rename}>
          <Field
            label="Tool name"
            name="name"
            required
            maxLength={80}
            defaultValue={tool.name}
            autoComplete="off"
            fault={problem}
          />
          <Field
            label="Link or short description"
            name="source"
            maxLength={500}
            defaultValue={tool.source}
            autoComplete="off"
          />
          <div className="acts">
            <Btn kind="main" type="submit" busy={busy}>
              Save
            </Btn>
            <Btn onClick={() => setDialog("none")}>Cancel</Btn>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={dialog === "remove"}
        title="Remove this tool?"
        onClose={() => setDialog("none")}
      >
        <p>
          <b>{tool.name}</b> comes off your list.{" "}
          {kept > 0
            ? `Its ${kept} saved ${kept === 1 ? "report stays" : "reports stay"} in your saved reports; delete them there if you want them gone.`
            : "It has no saved reports."}
        </p>
        {problem && (
          <p className="fault" role="alert">
            {problem}
          </p>
        )}
        <div className="acts">
          <Btn kind="stop" busy={busy} onClick={() => void remove()}>
            Remove tool
          </Btn>
          <Btn onClick={() => setDialog("none")}>Keep it</Btn>
        </div>
      </Dialog>
    </>
  );
}
