"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ask, Btn, IconBtn, Fault, toast } from "../../brightline/ui";
import { resumeCheck, newCheck } from "../../lib/check-id";
import { restore } from "../../lib/flow";
import { downloadPdf } from "../../lib/result-transport";

/**
 * What one saved report offers: open it again in the check ("Check again" when the legal content
 * has moved on), download its PDF, delete it. `input` is the saved answers.
 */
export function ReportActions({
  id,
  input,
  tool,
  again = false,
}: {
  id: string;
  input: string;
  tool: string;
  again?: boolean;
}) {
  const router = useRouter();
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  function open() {
    try {
      sessionStorage.setItem("aag-flow", input);
      const { answers } = JSON.parse(input) as { answers?: unknown };
      // "Check again" is a new run to be saved; "Open" shows one that already is.
      if (again) sessionStorage.removeItem("aag-saved");
      else sessionStorage.setItem("aag-saved", JSON.stringify(answers));
    } catch {
      return;
    }
    const check = (JSON.parse(input) as { check?: unknown }).check;
    if (typeof check === "string") resumeCheck(check);
    else newCheck();
    router.push("/check");
  }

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
    const response = await fetch("/api/account/delete-report", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ id }),
      redirect: "manual",
    }).catch(() => undefined);
    setBusy(false);
    // A redirect we chose not to follow comes back opaque: that is the success answer.
    if (response && (response.ok || response.type === "opaqueredirect")) {
      toast("The report is deleted.");
      router.refresh();
    } else setProblem("The report could not be deleted. Try again in a moment.");
  }

  return (
    <>
      <Btn kind={again ? "line" : "main"} small onClick={open}>
        {again ? "Check again" : "Open"}
        <span className="sr"> the report about {tool}</span>
      </Btn>
      <IconBtn
        icon="download"
        tip={pdf === "making" ? "Making your PDF" : "Download PDF"}
        about={` about ${tool}`}
        busy={pdf === "making"}
        onClick={() => {
          setPdf("making");
          downloadPdf(restore(input)).then(
            () => {
              setPdf("idle");
              toast("Your PDF is ready.");
            },
            () => setPdf("failed"),
          );
        }}
      />
      <IconBtn
        icon="trash"
        tip="Delete"
        about={` the report about ${tool}`}
        busy={busy}
        onClick={() => void remove()}
      />
      <Fault>{pdf === "failed" ? "The PDF could not be made. Try again." : problem}</Fault>
    </>
  );
}
