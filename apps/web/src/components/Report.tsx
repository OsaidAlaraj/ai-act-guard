"use client";

import { type Block, type FullAssessmentResult } from "@aag/engine";
import { useMemo, useState } from "react";
import { provision, type Flow } from "../lib/flow";
import { reportSections } from "../lib/report-input";
import { readable } from "../lib/report-view";

function Sources({ ids }: { ids: readonly string[] }) {
  return (
    <p className="small muted">
      Sources:{" "}
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && "; "}
          <a href={provision(id)?.sourceUrl} target="_blank" rel="noreferrer">
            {provision(id)?.title ?? id}
          </a>{" "}
          ({provision(id)?.binding ? "binding" : "guidance"})
        </span>
      ))}
    </p>
  );
}

/** A verdict block for a rule that does not apply: kept short, in one closed group. */
const isNot = (block: Block) =>
  block.type === "item" && block.heading.startsWith("Does not apply:");

function ReportBlock({ block }: { block: Block }) {
  const [copied, setCopied] = useState(false);
  if (block.type === "text") return <p>{block.text}</p>;
  if (block.type === "copy") {
    return (
      <div>
        <pre className="copy">{block.text}</pre>
        <button
          type="button"
          className="quiet"
          onClick={() =>
            // Without clipboard access the text above can still be selected by hand.
            void navigator.clipboard?.writeText(block.text).then(
              () => setCopied(true),
              () => {},
            )
          }
        >
          {copied ? "Copied" : "Copy text"}
        </button>
      </div>
    );
  }
  return (
    <div className="entry-block">
      <h3>{block.heading}</h3>
      {block.lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {block.sources && <Sources ids={block.sources} />}
    </div>
  );
}

/** Asks the server for the PDF of these answers and hands it to the browser. */
async function download(flow: Flow) {
  const response = await fetch("/api/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(flow),
  });
  if (!response.ok) throw new Error(`Report failed: ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = "ai-act-report.pdf";
  link.click();
  // Some browsers start the download a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function Report({ flow, result }: { flow: Flow; result: FullAssessmentResult }) {
  const sections = useMemo(
    () => readable(reportSections(flow, result, new Date().toISOString().slice(0, 10))),
    [flow, result],
  );
  const [state, setState] = useState<"idle" | "making" | "failed">("idle");
  const [at, setAt] = useState(0);
  // A section counts as read once the reader has been on it.
  const [seen, setSeen] = useState<ReadonlySet<number>>(new Set([0]));
  const go = (index: number) => {
    setAt(index);
    setSeen((before) => new Set(before).add(index));
  };
  const section = sections[at]!;
  const previous = sections[at - 1];
  const next = sections[at + 1];

  return (
    <section className="report" aria-label="Full report">
      <nav className="rail" aria-label="Report sections">
        <p className="kicker">You are reading</p>
        <ol>
          {sections.map((entry, i) => (
            <li key={entry.id} data-seen={seen.has(i) || undefined}>
              <button
                type="button"
                aria-current={i === at ? "step" : undefined}
                onClick={() => go(i)}
              >
                <span className="node" aria-hidden="true">
                  {seen.has(i) && i !== at ? "✓" : ""}
                </span>
                {entry.title}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="secondary"
          disabled={state === "making"}
          onClick={() => {
            setState("making");
            download(flow).then(
              () => setState("idle"),
              () => setState("failed"),
            );
          }}
        >
          {state === "making" ? "Making the PDF…" : "Download PDF"}
        </button>
        <p className="small muted">
          The PDF is not tagged. With a screen reader, read the report on this page.
        </p>
        {state === "failed" && (
          <p className="error" role="alert">
            The PDF could not be made. Try again.
          </p>
        )}
      </nav>
      <article aria-labelledby="report-title">
        <p className="kicker">
          {at + 1} of {sections.length}
        </p>
        <h3 id="report-title">{section.title}</h3>
        {section.id === "verdicts" ? (
          <>
            {section.blocks
              .filter((b) => !isNot(b))
              .map((block, j) => (
                <ReportBlock key={`${section.id}-${j}`} block={block} />
              ))}
            <details className="not-apply">
              <summary>Does not apply ({section.blocks.filter(isNot).length})</summary>
              <ul>
                {section.blocks.filter(isNot).map((block, j) => (
                  <li key={j}>
                    <b>
                      {block.type === "item" && block.heading.replace(/^Does not apply:\s*/, "")}
                    </b>
                    {block.type === "item" && <span>{block.lines[0]}</span>}
                    {block.type === "item" && block.sources && <Sources ids={block.sources} />}
                  </li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          section.blocks.map((block, j) => <ReportBlock key={`${section.id}-${j}`} block={block} />)
        )}
        <div className="report-nav">
          {previous ? (
            <button type="button" className="quiet" onClick={() => go(at - 1)}>
              ← {previous.title}
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button type="button" className="quiet" onClick={() => go(at + 1)}>
              {next.title} →
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
