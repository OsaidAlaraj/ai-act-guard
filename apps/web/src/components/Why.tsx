import { LEGAL_CONTENT_VERSION, type Fact, type Hint } from "@aag/engine";
import { profile, type ProfileRow } from "../lib/profile";
import type { Flow } from "../lib/flow";
import { sourceLabel } from "../lib/source-label";
import { sourceKind, whySource } from "../lib/why-source";
import { VerdictMark } from "./keel/VerdictDisc";

interface WhyProps {
  fact: Pick<Fact, "why">;
  /** What the tool's page says about this question, if anything. Shown as text, never as HTML. */
  hint: Hint | undefined;
  /** The page's host name; undefined when only a file or a description was given. */
  host: string | undefined;
  /** True once a page, file or description was read for this check. */
  read: boolean;
  /** The option the person picked right now, if any. */
  chosen: string | undefined;
}

/** The right column: the quote from the page, the law behind the question, and who said what. */
export function Why({ fact, hint, host, read, chosen }: WhyProps) {
  const source = whySource(fact);
  return (
    <section aria-labelledby="why-we-ask" className="keel-why">
      <h2 id="why-we-ask" className="keel-label">
        Why we ask
      </h2>
      {hint ? (
        <figure className="keel-page">
          <div className="keel-page-chrome">
            <span aria-hidden="true" className="keel-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="keel-url">{host ?? "your page"}</span>
          </div>
          <blockquote>
            <p>
              <mark>“{hint.quote}”</mark>
            </p>
          </blockquote>
          <figcaption>Found on your page. A suggestion only: you choose the answer.</figcaption>
        </figure>
      ) : (
        <div className="keel-note" data-state="you-told-us">
          <p>
            <b>
              {read
                ? "Nothing we read mentions this."
                : "No page was read, so there is nothing to quote."}
            </b>
          </p>
          <p>
            Your answer is the only evidence. We write it down as “You told us”.
            {chosen && (
              <>
                {" "}
                <span className="keel-chip keel-chip--ink">Your answer</span>
              </>
            )}
          </p>
        </div>
      )}
      <div className="keel-note">
        {source ? (
          <p className="keel-source">
            <span className="keel-chip" data-kind={sourceKind(source).toLowerCase()}>
              {sourceKind(source)}
            </span>{" "}
            <b>{sourceLabel(source.title)}</b>
          </p>
        ) : null}
        <p>{fact.why}</p>
        {source && (
          <p className="keel-version">
            Legal content version {LEGAL_CONTENT_VERSION} ·{" "}
            <a href={source.sourceUrl} target="_blank" rel="noreferrer">
              Read the provision (opens the EU text)
            </a>
          </p>
        )}
      </div>
    </section>
  );
}

/** Rows from the profile already filled in, each with a small disc and the answer in words. */
export function AlreadyAnswered({ flow }: { flow: Flow }) {
  const { company, tool } = profile(flow);
  // A suggestion nobody has confirmed is not an answer: it shows on its option, never here.
  const rows: ProfileRow[] = [...company, ...tool].filter((row) => row.state !== "suggested");
  return (
    <aside className="keel-answered" aria-label="Your profile">
      <h2 className="keel-label">Already answered</h2>
      {rows.length === 0 && <p className="keel-answered-none">Fills in as you answer.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.id} data-state={row.state}>
            <VerdictMark verdict={row.state === "answered" ? "applies" : "cannot-tell"} size="sm" />
            <span className="keel-answered-q">{row.label}</span>
            <span className="keel-answered-a">{row.value}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
