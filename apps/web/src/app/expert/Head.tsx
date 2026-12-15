"use client";

/** The dashboard's top line, with the way out. */
export function Head() {
  async function leave() {
    await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    window.location.assign("/expert/sign-in");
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
