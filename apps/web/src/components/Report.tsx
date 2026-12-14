"use client";

import { buildReport, type Block, type FullAssessmentResult } from "@aag/engine";
import { useMemo, useState } from "react";
import { provision, type Flow } from "../lib/flow";
import { reportInput } from "../lib/report-input";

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
    () => buildReport(reportInput(flow, result, new Date().toISOString().slice(0, 10))),
    [flow, result],
  );
  const [state, setState] = useState<"idle" | "making" | "failed">("idle");

  return (
    <section className="report" aria-label="Full report">
      <h2>Full report</h2>
      <p className="muted">
        Everything behind the result. Open a section, or take it all with you.
      </p>
      <button
        type="button"
        className="primary"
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
      {state === "failed" && (
        <p className="error" role="alert">
          The PDF could not be made. Try again.
        </p>
      )}
      {sections.map((section, i) => (
        <details key={section.id}>
          <summary>
            {i + 1}. {section.title}
          </summary>
          {section.blocks.map((block, j) => (
            <ReportBlock key={j} block={block} />
          ))}
        </details>
      ))}
    </section>
  );
}
