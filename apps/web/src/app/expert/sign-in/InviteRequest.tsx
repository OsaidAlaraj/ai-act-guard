"use client";

import { useState } from "react";
import { Btn, Fault, Field } from "../../../brightline/ui";

/** Under the invite-code form: a person with no code asks the admins for one. */
export function InviteRequest() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [problem, setProblem] = useState("");
  async function send(form: FormData) {
    setState("busy");
    setProblem("");
    const response = await fetch("/api/expert/invite-request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        name: form.get("name"),
        note: form.get("note"),
        website: form.get("website"),
      }),
    }).catch(() => undefined);
    if (response?.ok) return setState("done");
    setState("idle");
    setProblem(
      response?.status === 429
        ? "Too many requests. Try again later."
        : response?.status === 400
          ? "Enter a valid email address."
          : "The request could not be sent. Try again.",
    );
  }
  if (state === "done") {
    return (
      <p className="request-done" role="status">
        Thanks. If an admin approves, you will get an email with a one-time code.
      </p>
    );
  }
  return (
    <details className="request">
      <summary>No code? Request an invite</summary>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          void send(new FormData(event.currentTarget));
        }}
      >
        <Field label="Contact address" type="email" name="email" required autoComplete="email" />
        <Field label="Name (optional)" name="name" maxLength={120} autoComplete="name" />
        <Field
          label="Why do you want to join? (optional)"
          name="note"
          maxLength={300}
          autoComplete="off"
        />
        {/* A person never sees this field; a script that fills it is told it worked. */}
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="trap"
        />
        <Fault>{problem}</Fault>
        <div className="acts">
          <Btn kind="line" type="submit" busy={state === "busy"}>
            Request invite
          </Btn>
        </div>
      </form>
    </details>
  );
}
