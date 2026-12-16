"use client";

/** A console page that could not be loaded: say so plainly and offer another try. */
export default function ConsoleError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="expert console-state" role="alert">
      <h1>This page did not load</h1>
      <p>Something went wrong on our side. Your work in other pages is safe.</p>
      <button type="button" className="primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
