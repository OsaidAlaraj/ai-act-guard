"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const KEY = "keel-cases-closed";
const CHANGE = "keel-cases";

const subscribe = (done: () => void) => {
  window.addEventListener(CHANGE, done);
  return () => window.removeEventListener(CHANGE, done);
};

/** The case list folds away to give the case the whole width, and stays as it was left. */
export function QueuePanel({ count, children }: { count: number; children: ReactNode }) {
  const closed = useSyncExternalStore(
    subscribe,
    () => {
      const stored = window.localStorage.getItem(KEY);
      // Until someone chooses, a screen too narrow for three columns starts with the list folded.
      return stored === null ? window.matchMedia("(max-width: 1400px)").matches : stored === "yes";
    },
    () => false,
  );
  return (
    <nav className="queue" aria-label="Cases" data-closed={closed || undefined}>
      <div className="queue-head">
        <button
          type="button"
          className="queue-toggle"
          aria-expanded={!closed}
          onClick={() => {
            window.localStorage.setItem(KEY, closed ? "" : "yes");
            window.dispatchEvent(new Event(CHANGE));
          }}
        >
          <span>Cases ({count})</span>
          <i aria-hidden="true" />
        </button>
      </div>
      {!closed && children}
    </nav>
  );
}
