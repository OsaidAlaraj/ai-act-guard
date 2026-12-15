"use client";

/** The dashboard's top line, with the way out. */
export function Head() {
  async function leave() {
    const response = await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }).catch(() => undefined);
    // Only a confirmed sign-out leaves the page: otherwise the session is still live.
    if (response?.ok) window.location.assign("/expert/sign-in");
    else window.alert("Sign out did not work. Try again.");
  }

  return (
    <header className="expert-head">
      <p className="brand">
        <Logo />
        AI Act Guard · Expert dashboard
      </p>
      <button type="button" className="quiet" onClick={() => void leave()}>
        Sign out
      </button>
    </header>
  );
}
import { Logo } from "../../components/Logo";
