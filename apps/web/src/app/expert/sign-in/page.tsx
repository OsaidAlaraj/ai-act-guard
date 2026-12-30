"use client";

import { useState } from "react";
import { Auth } from "../../../brightline/auth";
import { Icon } from "../../../brightline/icons";
import { Btn, Fault, Field } from "../../../brightline/ui";
import "../../bl-expert.css";

/** Invited experts only: a first visit also needs the invite code. */
export default function SignIn() {
  const [joining, setJoining] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  // The rule for a new password shows once typing starts, and says when it is met.
  const [typed, setTyped] = useState(0);
  const [shown, setShown] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setProblem("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const response = await fetch(`/api/auth/${joining ? "sign-up" : "sign-in"}/email`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(joining ? { "x-invite-code": String(form.get("code")) } : {}),
      },
      body: JSON.stringify({ email, password, ...(joining ? { name: email } : {}) }),
    }).catch(() => undefined);
    if (response?.ok) return window.location.assign("/expert");
    setBusy(false);
    setProblem(
      response?.status === 404
        ? "The expert area is not set up on this server."
        : response?.status === 429
          ? "Too many attempts. Wait up to 15 minutes and try again."
          : !response || response.status >= 500
            ? "The server could not be reached. Try again."
            : joining
              ? "Could not create the account. Check the address, code and password."
              : "Wrong address or password.",
    );
  }

  return (
    <Auth who="expert">
      <h1>{joining ? "Create your account" : "Sign in"}</h1>
      <p>{joining ? "Use the one-time code you were given." : "For invited experts and admins."}</p>
      {/* Not action={...}: React clears an action form's fields after it runs, so a wrong code would
          wipe the email and password too. */}
      <form
        className="stack"
        // Before the page has woken up, a send must not put the password in the address.
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(new FormData(event.currentTarget));
        }}
      >
        <Field
          label="Email"
          type="email"
          name="email"
          required
          autoComplete="username"
          placeholder="name@example.test"
        />
        <div className="secret">
          <Field
            label="Password"
            type={shown ? "text" : "password"}
            name="password"
            required
            minLength={joining ? 12 : undefined}
            autoComplete={joining ? "new-password" : "current-password"}
            aria-describedby={joining ? "password-rule" : undefined}
            onChange={(event: { currentTarget: HTMLInputElement }) =>
              setTyped(event.currentTarget.value.length)
            }
          />
          <p id="password-rule" className="hint" role="status">
            {joining &&
              typed > 0 &&
              (typed >= 12
                ? "✓ At least 12 characters"
                : `At least 12 characters: ${12 - typed} to go`)}
          </p>
          <Btn
            small
            kind="quiet"
            className="btn-icon"
            data-tip={shown ? "Hide password" : "Show password"}
            aria-label={shown ? "Hide password" : "Show password"}
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
          >
            <Icon name={shown ? "eye-off" : "eye"} />
          </Btn>
        </div>
        {joining && (
          <Field label="Invite code" name="code" type="password" required autoComplete="off" />
        )}
        <Fault>{problem}</Fault>
        <div className="acts">
          <Btn kind="main" type="submit" busy={busy}>
            {busy
              ? joining
                ? "Setting up your account…"
                : "Signing you in…"
              : joining
                ? "Create account"
                : "Sign in"}
          </Btn>
          <Btn
            kind="quiet"
            onClick={() => {
              setProblem("");
              setJoining(!joining);
            }}
          >
            {joining ? "I already have an account" : "First time here? Use your invite"}
          </Btn>
        </div>
      </form>
    </Auth>
  );
}
