"use client";

import "../site/home.css";

/** A page that could not be shown: say so plainly and offer another try. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="kh">
      <main id="main" className="kh-doc kh-doc--lost" role="alert">
        <h1>This page did not load</h1>
        <p className="kh-muted">Something went wrong on our side.</p>
        <p className="kh-actions">
          <button type="button" className="kh-btn kh-btn--ink" onClick={reset}>
            Try again
          </button>
        </p>
      </main>
    </div>
  );
}
