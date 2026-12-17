"use client";

import { Logo } from "../../../components/Logo";
import { useState } from "react";
import "../console.css";

/** Invited experts only: a first visit also needs the invite code. */
export default function SignIn() {
  const [joining, setJoining] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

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
    <main className="page">
      <p className="brand">
        <Logo />
        Keel · Expert dashboard
      </p>
      {/* Not action={...}: React clears an action form's fields after it runs, so a wrong code would
          wipe the email and password too. */}
      <form
        className="card sign-in"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(new FormData(event.currentTarget));
        }}
      >
        <h1>{joining ? "Create your account" : "Sign in"}</h1>
        <p className="lede">
          {joining ? "Use the one-time code you were given." : "For invited experts and admins."}
        </p>
        <label className="field">
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label className="field">
          Password{joining && " (at least 12 characters)"}
          <input
            name="password"
            type="password"
            required
            {...(joining ? { minLength: 12 } : {})}
            autoComplete={joining ? "new-password" : "current-password"}
          />
        </label>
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
        <button type="submit" className="primary" disabled={busy}>
          {joining ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          className="quiet"
          onClick={() => {
            setProblem("");
            setJoining(!joining);
          }}
        >
          {joining ? "I already have an account" : "First time here? Use your invite"}
        </button>
      </form>
    </main>
  );
}
