"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconBtn, ask, toast } from "../../brightline/ui";

/** Deletes one saved report, after asking. The route answers with a redirect, so the list is read again. */
export function DeleteReport({ id, tool }: { id: string; tool: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function remove() {
    const yes = await ask({
      title: "Delete this report?",
      text: `The report about ${tool} and its to-do notes are deleted. This cannot be undone.`,
      yes: "Delete report",
      stop: true,
    });
    if (!yes) return;
    setBusy(true);
    setProblem("");
    const sent = await fetch("/api/account/delete-report", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id }),
    }).catch(() => undefined);
    setBusy(false);
    if (!sent?.ok) {
      setProblem("The report could not be deleted. Try again in a moment.");
      return;
    }
    toast("Report deleted.");
    router.refresh();
  }
  return (
    <>
      <IconBtn
        icon="trash"
        tip="Delete"
        about={` ${tool}`}
        busy={busy}
        onClick={() => void remove()}
      />
      {problem && (
        <p className="fault" role="alert">
          {problem}
        </p>
      )}
    </>
  );
}
