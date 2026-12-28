"use client";

import { useState, type FormEvent } from "react";
import { buttonClass } from "../components/keel/Button";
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
        ? "You have written a few times already. Try again later."
        : response?.status === 400
          ? ((await response.json().catch(() => ({}))) as { problem?: string }).problem ||
            "Please check what you wrote."
          : "The message could not be sent. Try again in a moment.",
    );
  }

  if (state === "sent") {
    return (
      <div className="kh-sent" role="status">
        <h3>Message sent.</h3>
        <p>{words.thanks}</p>
      </div>
    );
  }
  return (
    <form className="kh-form" onSubmit={(e) => void submit(e)}>
      <p className="kh-muted kh-small">All fields are required.</p>
      <label className="kh-label">
        {words.nameLabel}
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label className="kh-label">
        {words.emailLabel}
        <input name="email" type="email" required maxLength={200} autoComplete="email" />
      </label>
      <label className="kh-label">
        {words.kindLabel}
        <select name="kind" defaultValue={words.kinds[0]}>
          {words.kinds.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
      </label>
      <label className="kh-label">
        {words.messageLabel}
        <textarea name="message" required maxLength={3000} rows={5} />
      </label>
      {/* People never see this one; a script that fills every field is told it worked. */}
      <label className="site-trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="kh-muted kh-small">{words.privacy}</p>
      {problem && (
        <p className="kh-error" role="alert">
          {problem}
        </p>
      )}
      <button type="submit" className={buttonClass("primary")} disabled={state === "sending"}>
        {words.button}
      </button>
    </form>
  );
}
