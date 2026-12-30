"use client";

import { useActionState } from "react";
import { Btn, Fault } from "../../brightline/ui";
import { writeDescription } from "./actions";

/** Asks for the AI description, and says while it works and when it could not. */
export function DescribeForm({ id }: { id: string }) {
  const [state, action, busy] = useActionState(writeDescription, { problem: "" });
  return (
    <form action={action}>
      <input type="hidden" name="case" value={id} />
      <Btn small icon="spark" type="submit" busy={busy}>
        {busy ? "Working…" : "Write one with AI"}
      </Btn>
      {!busy && <Fault>{state.problem}</Fault>}
    </form>
  );
}
