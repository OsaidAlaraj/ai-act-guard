"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Btn, Field } from "../../brightline/ui";
import { LINK_MINUTES } from "../../lib/account-constants";

/** Asks for an address and says the same thing whether or not it has an account. */
export function SignInForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [fault, setFault] = useState("");
  const [to, setTo] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state === "sent") heading.current?.focus();
  }, [state]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "")
      .trim()
      .toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setFault("Enter an email address, such as you@company.example.");
      return;
    }
    setFault("");
    setState("sending");
    const response = await fetch("/api/account/sign-in", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => undefined);
    setTo(email);
    setState(response?.ok ? "sent" : "failed");
  }
  if (state === "sent") {
    return (
      <div role="status">
        <h2 ref={heading} tabIndex={-1}>
          Check your email.
        </h2>
        <p className="lead">
          If <b>{to}</b> has saved reports, a sign-in link is on its way. It works once, for{" "}
          {LINK_MINUTES} minutes.
        </p>
        <Btn kind="quiet" onClick={() => setState("idle")}>
          Use another address
        </Btn>
      </div>
    );
  }
  return (
    <form className="stack" onSubmit={submit} noValidate>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={200}
        placeholder="you@company.example"
        fault={
          fault ||
          (state === "failed"
            ? "We could not send it. Check the address and try again in a moment."
            : undefined)
        }
      />
      <Btn kind="main" type="submit" busy={state === "sending"}>
        Send me a link
      </Btn>
    </form>
  );
}
