"use client";

import { exportName } from "../lib/file-name";
import { type Block, type ChecklistAnswerMap, type FullAssessmentResult } from "@aag/engine";
import { useMemo, useRef, useState } from "react";
import type { Flow } from "../lib/flow";
import { reportSections } from "../lib/report-input";
import { readable } from "../lib/report-view";
import { ReportBlock, Sources } from "./ReportBlock";

/** A verdict block for a rule that does not apply: kept short, in one closed group. */
const isNot = (block: Block) =>
  block.type === "item" && block.heading.startsWith("Does not apply:");

/** Asks the server for the PDF of these answers and hands it to the browser. */
export async function downloadReport(flow: Flow, checklist: ChecklistAnswerMap = {}) {
  const response = await fetch("/api/report", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...flow, checklist }),
  });
  if (!response.ok) throw new Error(`Report failed: ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = exportName(flow.tool, "report", "pdf");
  link.click();
  // Some browsers start the download a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function Report({
  flow,
  result,
  checklist = {},
}: {
  flow: Flow;
  result: FullAssessmentResult;
  checklist?: ChecklistAnswerMap;
}) {
  const sections = useMemo(
    () => readable(reportSections(flow, result, new Date().toISOString().slice(0, 10), checklist)),
    [flow, result, checklist],
  );
  const [state, setState] = useState<"idle" | "making" | "failed">("idle");
  const [at, setAt] = useState(0);
  const section = sections[at]!;
  const previous = sections[at - 1];
  const next = sections[at + 1];
  const article = useRef<HTMLElement>(null);

  /** On a phone the section list sits above the words, so a new section is brought to its top. */
  function open(i: number) {
    setAt(i);
    if (!window.matchMedia("(max-width: 800px)").matches) return;
    requestAnimationFrame(() => article.current?.scrollIntoView({ block: "start" }));
  }

  return (
    <section className="report" aria-label="Full report">
      <nav className="rail" aria-label="Report sections">
        <p className="kicker">You are reading</p>
        <select
          className="section-pick"
          aria-label="Report section"
          value={at}
          onChange={(event) => open(Number(event.target.value))}
        >
          {sections.map((entry, i) => (
            <option key={entry.id} value={i}>
              {i + 1}. {entry.title}
            </option>
          ))}
        </select>
        <ol>
          {sections.map((entry, i) => (
            <li key={entry.id}>
              <button
                type="button"
                aria-current={i === at ? "step" : undefined}
                onClick={() => setAt(i)}
              >
                <span className="node" aria-hidden="true" />
                {entry.title}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="secondary pdf"
          aria-describedby="pdf-note"
          aria-busy={state === "making"}
          data-making={state === "making" || undefined}
          disabled={state === "making"}
          onClick={() => {
            setState("making");
            downloadReport(flow, checklist).then(
              () => setState("idle"),
              () => setState("failed"),
            );
          }}
        >
          Download PDF
        </button>
        <span className="sr-only" role="status">
          {state === "making" ? "Making the PDF" : ""}
        </span>
        <p className="sr-only" id="pdf-note">
          The PDF is not tagged. With a screen reader, read the report on this page.
        </p>
        {state === "failed" && (
          <p className="error" role="alert">
            The PDF could not be made. Try again.
          </p>
        )}
      </nav>
      <article ref={article} aria-labelledby="report-title" data-section={section.id}>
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
            <button type="button" className="secondary" onClick={() => open(at - 1)}>
              ← <span className="nav-long">{previous.title}</span>
              <span className="nav-short">Back</span>
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button type="button" className="primary" onClick={() => open(at + 1)}>
              <span className="nav-long">{next.title}</span>
              <span className="nav-short">Next</span> →
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
