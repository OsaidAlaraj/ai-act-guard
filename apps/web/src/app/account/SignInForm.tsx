"use client";

import { useId, useState, type FormEvent } from "react";
import { LINK_MINUTES } from "../../lib/account-constants";
import { Button } from "../../components/keel/Button";

/** Asks for an address and says the same thing whether or not it has an account. */
export function SignInForm() {
  const field = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "");
    setState("sending");
    const response = await fetch("/api/account/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => undefined);
    setState(response?.ok ? "sent" : "failed");
  }
  if (state === "sent") {
    return (
      <p className="keel-account-card" role="status">
        If that address has saved reports, a sign-in link is on its way. It works once, for{" "}
        {LINK_MINUTES} minutes.
      </p>
    );
  }
  return (
    <form className="keel-account-form" onSubmit={submit}>
      <label htmlFor={field}>Your email</label>
      <div className="keel-account-row">
        <input
          id={field}
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={state === "failed" || undefined}
          aria-describedby={state === "failed" ? `${field}-error` : undefined}
          maxLength={200}
          placeholder="you@company.example"
        />
        <Button variant="primary" type="submit" disabled={state === "sending"}>
          Send me a link
        </Button>
      </div>
      {state === "failed" && (
        <p id={`${field}-error`} className="error" role="alert">
          We could not send it. Check the address and try again in a moment.
        </p>
      )}
    </form>
  );
}
