"use client";

import Link from "next/link";
import { Glow } from "../../../components/glow/Glow";
import "../../skin.css";
import { useState } from "react";
import { Button } from "../../../components/keel/Button";
import "../console.css";
import "../desk.css";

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
    <main id="main" className="keel-stage desk-signin skin auth">
      <Glow />
      <div className="auth-frame">
        <div className="auth-panel desk-signin">
          {/* Not action={...}: React clears an action form's fields after it runs, so a wrong code would
          wipe the email and password too. */}
          <form
            className="desk-signin-card"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(new FormData(event.currentTarget));
            }}
          >
            <p className="desk-signin-brand">
              <Link href="/" className="brand-home" aria-label="Keel, front page">
                Keel · Expert area
              </Link>
            </p>
            <h1 className="keel-headline">{joining ? "Create your account" : "Sign in"}</h1>
            <p className="desk-sub">
              {joining
                ? "Use the one-time code you were given."
                : "For invited experts and admins."}
            </p>
            <label className="field">
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
                placeholder="name@example.test"
              />
            </label>
            <div className="password">
              <label className="field">
                Password
                <input
                  name="password"
                  type={shown ? "text" : "password"}
                  required
                  {...(joining ? { minLength: 12, "aria-describedby": "password-rule" } : {})}
                  onChange={(event) => setTyped(event.target.value.length)}
                  autoComplete={joining ? "new-password" : "current-password"}
                />
              </label>
              <button
                type="button"
                className="peek"
                aria-label="Show password"
                aria-pressed={shown}
                onClick={() => setShown(!shown)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {shown && <path d="M4 20 20 4" />}
                </svg>
              </button>
            </div>
            {joining && (
              <p
                id="password-rule"
                className="rule"
                data-met={typed >= 12 || undefined}
                role="status"
              >
                {typed > 0 &&
                  (typed >= 12
                    ? "✓ At least 12 characters"
                    : `At least 12 characters: ${12 - typed} to go`)}
              </p>
            )}
            {joining && (
              <label className="field">
                Invite code
                <input name="code" type="password" required autoComplete="off" />
              </label>
            )}
            {problem && (
              <p className="error" role="alert">
                {problem}
              </p>
            )}
            <Button variant="primary" type="submit" disabled={busy}>
              {joining ? "Create account" : "Sign in"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setProblem("");
                setJoining(!joining);
              }}
            >
              {joining ? "I already have an account" : "First time here? Use your invite"}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
