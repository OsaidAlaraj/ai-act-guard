"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Btn, Field } from "../../brightline/ui";
import { LINK_MINUTES } from "../../lib/account-constants";

const BAD = "Enter an email address, such as you@company.example.";

/** Asks for an address and says the same thing whether or not it has an account. */
export function SignInForm() {
  const email = useRef<HTMLInputElement>(null);
  const sent = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "bad">("idle");
  // Focus follows what happened: to the field when it needs another try, to the note when it was sent.
  useEffect(() => {
    if (state === "bad" || state === "failed") email.current?.focus();
    if (state === "sent") sent.current?.focus();
  }, [state]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const address = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setState("bad");
      return;
    }
    setState("sending");
    const response = await fetch("/api/account/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: address }),
    }).catch(() => undefined);
    setState(response?.ok ? "sent" : "failed");
  }
  if (state === "sent") {
    return (
      <>
        <div className="mailbox" ref={sent} tabIndex={-1} role="status">
          <h2>Check your email.</h2>
          <p>
            If that address has saved reports, a sign-in link is on its way. It works once, for{" "}
            {LINK_MINUTES} minutes.
          </p>
        </div>
        <Btn kind="quiet" onClick={() => setState("idle")}>
          Use another address
        </Btn>
      </>
    );
  }
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Field
        label="Your email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={200}
        placeholder="you@company.example"
        inputRef={email}
        fault={
          state === "bad"
            ? BAD
            : state === "failed"
              ? "We could not send it. Check the address and try again in a moment."
              : undefined
        }
      />
      <Btn kind="main" type="submit" busy={state === "sending"}>
        Send me a link
      </Btn>
    </form>
  );
}
