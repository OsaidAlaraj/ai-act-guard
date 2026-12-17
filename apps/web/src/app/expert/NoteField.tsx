"use client";

import { useRef, useState, useTransition } from "react";
import { polishNote } from "./actions";

/** A free-text answer with a button that offers a tidied version; the expert chooses to use it. */
export function NoteField({
  name,
  label,
  defaultValue,
  canPolish,
}: {
  name: string;
  /** The field's name, kept to the textarea so the buttons beside it do not become part of it. */
  label: string;
  defaultValue: string;
  canPolish: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [offer, setOffer] = useState<string>();
  // Nothing to tidy in an empty box.
  const [empty, setEmpty] = useState(!String(defaultValue ?? "").trim());
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();

  const ask = () =>
    start(async () => {
      setOffer(undefined);
      setMessage("");
      const current = box.current?.value ?? "";
      const reply = await polishNote(current);
      if (reply.text === undefined) setMessage(reply.problem ?? "");
      else if (reply.text === current.trim()) setMessage("Nothing to fix.");
      else setOffer(reply.text);
    });

  return (
    <>
      <textarea
        ref={box}
        name={name}
        aria-label={label}
        maxLength={4000}
        defaultValue={defaultValue}
        onChange={(event) => setEmpty(!event.target.value.trim())}
      />
      {canPolish && (
        <span className="polish">
          <button type="button" className="ai-fix" onClick={ask} disabled={busy || empty}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6ZM19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" />
            </svg>
            {busy ? "Working…" : "Fix with AI"}
          </button>
          <span role="status" className="muted small">
            {message}
          </span>
        </span>
      )}
      {offer !== undefined && (
        <span className="offer">
          <span className="muted small">AI version, check it before you use it</span>
          <span className="offer-text">{offer}</span>
          <span className="polish">
            <button
              type="button"
              className="primary"
              onClick={() => {
                if (box.current) {
                  box.current.value = offer;
                  box.current.dispatchEvent(new Event("input", { bubbles: true }));
                }
                setOffer(undefined);
                setMessage("Replaced. Save to keep it.");
              }}
            >
              Use this
            </button>
            <button type="button" className="secondary" onClick={() => setOffer(undefined)}>
              Keep mine
            </button>
          </span>
        </span>
      )}
    </>
  );
}
