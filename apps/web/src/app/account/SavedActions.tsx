"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { newCheck } from "../../lib/check-id";
import { restore } from "../../lib/flow";
import { downloadReport } from "../../components/Report";
import { Button } from "../../components/keel/Button";

/** Open this report again in the check, or download its PDF. `input` is the saved answers. */
export function SavedActions({ input }: { input: string }) {
  const router = useRouter();
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  return (
    <>
      <Button
        variant="primary"
        onClick={() => {
          try {
            sessionStorage.setItem("aag-flow", input);
          } catch {
            return;
          }
          newCheck();
          router.push("/check");
        }}
      >
        Open
      </Button>
      <Button
        variant="secondary"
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
      {pdf === "failed" && (
        <span className="error" role="alert">
          The PDF could not be made.
        </span>
      )}
    </>
  );
}
