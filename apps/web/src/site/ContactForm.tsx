"use client";

import { useState, type FormEvent } from "react";
import { Logo } from "../components/Logo";
import type { HomeDoc } from "./defaults";

/** The contact form. What is sent reaches the admin's inbox; it is never shown back as HTML. */
export function ContactForm({ words }: { words: HomeDoc["contact"] }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState("sending");
    setProblem("");
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    }).catch(() => undefined);
    if (response?.ok) return setState("sent");
    setState("idle");
    setProblem(
      response?.status === 429
        ? "You have written a few times already. Please try again later."
        : response?.status === 400
          ? ((await response.json().catch(() => ({}))) as { problem?: string }).problem ||
            "Please check what you wrote."
          : "The message could not be sent. Please try again.",
    );
  }

  if (state === "sent") {
    return (
      <div className="sent-done" role="status">
        <Logo large />
        <h3>Message sent.</h3>
        <p>{words.thanks}</p>
      </div>
    );
  }
  return (
    <form className="site-form" onSubmit={(e) => void submit(e)}>
      <label className="site-field">
        {words.nameLabel}
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label className="site-field">
        {words.emailLabel}
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>
      <label className="site-field">
        {words.kindLabel}
        <select name="kind" defaultValue={words.kinds[0]}>
          {words.kinds.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
      </label>
      <label className="site-field">
        {words.messageLabel}
        <textarea name="message" required maxLength={3000} rows={5} />
      </label>
      {/* People never see this one; a script that fills every field is told it worked. */}
      <label className="site-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="muted small">{words.privacy}</p>
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
      <button type="submit" className="primary" disabled={state === "sending"}>
        {words.button}
      </button>
    </form>
  );
}
