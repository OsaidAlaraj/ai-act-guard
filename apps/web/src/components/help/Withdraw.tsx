"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Btn, Fault, ask } from "../../brightline/ui";
import { HELP_COPY } from "../../lib/help";

/** Withdraws a help request after asking, then goes to the list. */
export function Withdraw({ url, after }: { url: string; after: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function go() {
    const yes = await ask({
      title: "Withdraw this request?",
      text: HELP_COPY.withdrawNote,
      yes: "Withdraw and delete",
      stop: true,
    });
    if (!yes) return;
    setBusy(true);
    setProblem("");
    const response = await fetch(url, { method: "DELETE" }).catch(() => undefined);
    setBusy(false);
    if (response?.ok) router.push(after);
    else setProblem("That did not work. Try again in a moment.");
  }
  return (
    <>
      <Btn small busy={busy} onClick={() => void go()}>
        {HELP_COPY.withdraw}
      </Btn>
      <Fault>{problem}</Fault>
    </>
  );
}
