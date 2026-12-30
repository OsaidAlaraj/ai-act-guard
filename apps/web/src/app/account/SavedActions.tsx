"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, IconBtn } from "../../brightline/ui";
import { downloadReport } from "../../components/Report";
import { resumeCheck, newCheck } from "../../lib/check-id";
import { restore } from "../../lib/flow";

/** Open this report again in the check, check it afresh, or download its PDF. `input` is the saved answers. */
export function SavedActions({
  input,
  name,
  again = false,
  small = false,
  refresh = true,
}: {
  input: string;
  name: string;
  /** The legal content has moved on, or this report cannot be compared: say "Check again". */
  again?: boolean;
  /** One quiet button, for a list inside a card. */
  small?: boolean;
  /** Offer "Check again" and the PDF beside the main button. */
  refresh?: boolean;
}) {
  const router = useRouter();
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  // "Check again" is a new run to be saved; "Open" shows one that already is (and offers no second save, F-40).
  function go(fresh: boolean) {
    try {
      sessionStorage.setItem("aag-flow", input);
      const { answers } = JSON.parse(input) as { answers?: unknown };
      if (fresh) sessionStorage.removeItem("aag-saved");
      else sessionStorage.setItem("aag-saved", JSON.stringify(answers));
    } catch {
      return;
    }
    const check = (JSON.parse(input) as { check?: unknown }).check;
    if (typeof check === "string") resumeCheck(check);
    else newCheck();
    router.push("/check");
  }
  return (
    <>
      <Btn
        kind={small ? "quiet" : "main"}
        small
        aria-label={`${again ? "Check again" : "Open"} ${name}`}
        onClick={() => go(again)}
      >
        {again ? "Check again" : "Open"}
      </Btn>
      {refresh && (
        <>
          {!again && (
            <IconBtn
              icon="again"
              tip="Check again"
              about={`, as a new check: ${name}`}
              onClick={() => go(true)}
            />
          )}
          <IconBtn
            icon="download"
            tip={pdf === "making" ? "Making your PDF" : "Download PDF"}
            about={` of ${name}`}
            busy={pdf === "making"}
            onClick={() => {
              setPdf("making");
              downloadReport(restore(input)).then(
                () => setPdf("idle"),
                () => setPdf("failed"),
              );
            }}
          />
        </>
      )}
      <span className="sr" role="status">
        {pdf === "making" ? "Making the PDF" : ""}
      </span>
      {pdf === "failed" && (
        <p className="fault" role="alert">
          The PDF could not be made. Try again.
        </p>
      )}
    </>
  );
}
