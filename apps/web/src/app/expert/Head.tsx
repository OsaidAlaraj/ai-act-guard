"use client";

import Link from "next/link";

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
      <nav aria-label="Expert pages">
        <Link href="/expert">Cases</Link>
        <Link href="/expert/test-cases">Test cases</Link>
      </nav>
      <button type="button" className="quiet" onClick={() => void leave()}>
        Sign out
      </button>
    </header>
  );
}
import { Logo } from "../../components/Logo";
