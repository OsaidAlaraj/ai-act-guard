"use client";
// The expert's one button on a help request: move it to its next stage.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Fault, ask, toast } from "../../brightline/ui";

export function MoveOn({
  url,
  to,
  children,
}: {
  url: string;
  to: "accepted" | "in-progress" | "delivered";
  children: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run() {
    if (busy) return;
    if (
      to === "delivered" &&
      !(await ask({
        title: "Mark as delivered?",
        text: "The customer can no longer send messages, and files are removed after 90 days.",
        yes: "Mark delivered",
      }))
    )
      return;
    setBusy(true);
    setProblem("");
    try {
      const sent = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: to }),
      });
      if (!sent.ok) {
        setProblem("That did not work. Try again in a moment.");
        return;
      }
      toast("Done.");
      router.refresh();
    } catch {
      setProblem("That did not work. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Btn kind="main" busy={busy} onClick={() => void run()}>
        {children}
      </Btn>
      <Fault>{problem}</Fault>
    </>
  );
}
