"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { resumeCheck, newCheck } from "../../lib/check-id";
import { restore } from "../../lib/flow";
import { downloadReport } from "../../components/Report";
import { Button } from "../../components/keel/Button";

/** Open this report again in the check, or download its PDF. `input` is the saved answers. */
export function SavedActions({ input, name }: { input: string; name: string }) {
  const router = useRouter();
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  return (
    <>
      <Button
        variant="primary"
        aria-label={`Open ${name}`}
        onClick={() => {
          try {
            sessionStorage.setItem("aag-flow", input);
          } catch {
            return;
          }
          const check = (JSON.parse(input) as { check?: unknown }).check;
          if (typeof check === "string") resumeCheck(check);
          else newCheck();
          router.push("/check");
        }}
      >
        Open
      </Button>
      <Button
        variant="secondary"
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
        <span className="error" role="alert">
          The PDF could not be made.
        </span>
      )}
    </>
  );
}
