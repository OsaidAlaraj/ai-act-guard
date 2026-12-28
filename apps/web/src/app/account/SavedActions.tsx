"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resumeCheck, newCheck } from "../../lib/check-id";
import { restore } from "../../lib/flow";
import { downloadReport } from "../../components/Report";
import { Button } from "../../components/ui/button";

/** Open this report again in the check, or download its PDF. `input` is the saved answers. */
export function SavedActions({
  input,
  name,
  again = false,
}: {
  input: string;
  name: string;
  /** The legal content has moved on, or this report cannot be compared: say "Check again". */
  again?: boolean;
}) {
  const router = useRouter();
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  return (
    <>
      <Button
        size="sm"
        aria-label={`${again ? "Check again" : "Open"} ${name}`}
        onClick={() => {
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
        }}
      >
        {again ? "Check again" : "Open"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        aria-label={`Download PDF of ${name}`}
        disabled={pdf === "making"}
        aria-busy={pdf === "making"}
        onClick={() => {
          setPdf("making");
          downloadReport(restore(input)).then(
            () => setPdf("idle"),
            () => setPdf("failed"),
          );
        }}
      >
        Download PDF
      </Button>
      <span className="sr-only" role="status">
        {pdf === "making" ? "Making the PDF" : ""}
      </span>
      {pdf === "failed" && (
        <span className="error text-sm" role="alert">
          The PDF could not be made.
        </span>
      )}
    </>
  );
}
