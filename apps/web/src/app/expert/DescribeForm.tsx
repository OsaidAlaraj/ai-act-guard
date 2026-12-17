"use client";

import { useActionState } from "react";
import { writeDescription } from "./actions";

/** Asks for the AI description, and says while it works and when it could not. */
export function DescribeForm({ id }: { id: string }) {
  const [state, action, busy] = useActionState(writeDescription, { problem: "" });
  return (
    <form action={action}>
      <input type="hidden" name="case" value={id} />
      <button type="submit" className="secondary" disabled={busy}>
        {busy ? "Working…" : "Write one with AI"}
      </button>
      {state.problem && !busy && (
        <p className="error" role="alert">
          {state.problem}
        </p>
      )}
    </form>
  );
}
