"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Btn, Wordmark } from "../brightline/ui";
import { Code } from "../site/Lost";

/** A page that could not be shown: say so plainly and offer another try. */
export default function PageError({ reset }: { error: Error; reset: () => void }) {
  const expert = usePathname().startsWith("/expert");
  return (
    <main id="main" tabIndex={-1} className="lost lost-alone">
      <Wordmark />
      <div role="alert">
        <h1>This page did not load</h1>
        <p className="lead">
          Something went wrong on our side.{expert && " Your work in other pages is safe."}
        </p>
        <div className="acts">
          <Btn kind="main" onClick={reset}>
            Try again
          </Btn>
          <Link className="btn btn-line" href={expert ? "/expert" : "/"}>
            {expert ? "Go to the overview" : "Go to the front page"}
          </Link>
        </div>
      </div>
      <Code n={500} />
    </main>
  );
}
