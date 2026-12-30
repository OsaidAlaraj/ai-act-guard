"use client";

import Link from "next/link";
import { Code } from "../brightline/lost";
import { Btn, Wordmark } from "../brightline/ui";

/** A page that could not be shown: say so plainly and offer another try. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" tabIndex={-1} className="lost lost-alone">
      <Wordmark />
      <div role="alert">
        <h1>This page did not load</h1>
        <p className="lead">Something went wrong on our side.</p>
        <div className="acts">
          <Btn kind="main" onClick={reset}>
            Try again
          </Btn>
          <Link className="btn btn-line" href="/">
            Go to the front page
          </Link>
        </div>
      </div>
      <Code n={500} />
    </main>
  );
}
