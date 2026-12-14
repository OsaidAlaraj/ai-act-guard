"use client";

import type { FullAssessmentResult, FullObligation, ReviewLevel, StepVerdict } from "@aag/engine";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { dutySide, factById, provision, ruleTitle, type Flow } from "../lib/flow";
import { own, shared } from "../lib/shared";
import { Octagram } from "./Octagram";
import { Report } from "./Report";

const VERDICTS: Record<StepVerdict, string> = {
  applies: "● Applies",
  "does-not-apply": "○ Does not apply",
  "cannot-tell": "◐ Can’t tell yet",
};

/** Reading order: what you must do, then what is open, then the rest. */
const GROUPS: readonly (readonly [StepVerdict, string])[] = [
  ["applies", "Applies to you"],
  ["cannot-tell", "Still open"],
  ["does-not-apply", "Does not apply"],
];

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const REVIEW: Record<Exclude<ReviewLevel, "automatic">, string> = {
  "compliance-expert": "Have a compliance expert check this",
  lawyer: "Have a lawyer check this before you act",
};

const SIDE = { provider: "Provider duty", deployer: "Deployer duty" } as const;

function summary(obligations: readonly FullObligation[]): string {
  const count = (v: StepVerdict) => obligations.filter((o) => o.verdict === v).length;
  if (count("does-not-apply") === obligations.length) {
    return `None of the ${obligations.length} rules applies on your answers.`;
  }
  const applies = count("applies");
  const open = count("cannot-tell");
  const parts = [applies === 1 ? "1 rule applies" : `${applies} rules apply`];
  if (open) parts.push(`${open} still open`);
  parts.push(
    `${count("does-not-apply")} ${count("does-not-apply") === 1 ? "does" : "do"} not apply`,
  );
  return `${parts.join(", ")}.`;
}

interface Props {
  flow: Flow;
  result: FullAssessmentResult;
  onChange: (id: string) => void;
  onAskExpert: () => void;
}

/** Sends a result that needs an expert to their queue, and says whether it arrived. */
function useExpertQueue(flow: Flow, needed: boolean) {
  const [sent, setSent] = useState<"sending" | "sent" | "failed">("sending");
  useEffect(() => {
    if (!needed) return;
    const abort = new AbortController();
    void fetch("/api/cases", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(flow),
      signal: abort.signal,
    }).then(
      (response) => setSent(response.ok ? "sent" : "failed"),
      () => !abort.signal.aborted && setSent("failed"),
    );
    return () => abort.abort();
  }, [flow, needed]);
  return sent;
}

const SENT = {
  sending: "Sending this to an expert…",
  sent: "Sent to an expert, with your answers, company and tool name.",
  failed: "This could not be sent to an expert. Download the report and share it yourself.",
} as const;

export function Result({ flow, result, onChange, onAskExpert }: Props) {
  const { tool, order: answered } = flow;
  const sent = useExpertQueue(flow, result.review.level !== "automatic");
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const ordered = GROUPS.flatMap(([verdict]) =>
    result.obligations.filter((o) => o.verdict === verdict),
  );

  return (
    <m.section
      initial={{ y: 24 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <p className="label">Your result</p>
      <h1 ref={heading} tabIndex={-1}>
        What applies to {tool}
      </h1>
      <p className="lead">{summary(result.obligations)}</p>
      <p className="muted small">
        AI-generated indicative assessment, not legal advice. Legal content version{" "}
        {result.legalContentVersion}.
      </p>
      {result.review.level !== "automatic" && (
        <aside className="review" aria-label="Expert review">
          <h2>{REVIEW[result.review.level]}</h2>
          <ul>
            {result.review.fired.map((rule) => (
              <li key={rule.ruleId}>{rule.reason}</li>
            ))}
          </ul>
          <p className="small" role="status">
            {SENT[sent]}
          </p>
        </aside>
      )}
      {result.review.level === "automatic" && (
        <p>
          <button type="button" className="secondary" onClick={onAskExpert}>
            Talk to an expert
          </button>{" "}
          <span className="muted small">Sends your answers, company and tool name.</span>
        </p>
      )}
      {/* The star shows what needs attention; the rest is listed below. */}
      {ordered.some((o) => o.verdict !== "does-not-apply") && (
        <Octagram obligations={ordered.filter((o) => o.verdict !== "does-not-apply")} tool={tool} />
      )}
      {GROUPS.map(([verdict, title]) => {
        const group = ordered.filter((o) => o.verdict === verdict);
        if (group.length === 0) return null;
        const common = verdict === "cannot-tell" ? shared(group) : { tail: [], missing: [] };
        const ask = (id: string) => (
          <p key={id} className="missing">
            {factById(id)?.question ?? id}{" "}
            {answered.includes(id) && (
              <button type="button" className="quiet" onClick={() => onChange(id)}>
                Change answer
              </button>
            )}
          </p>
        );
        const cards = (
          <ul className="duties">
            {group.map((o) => (
              <li key={o.ruleId} id={`duty-${o.ruleId}`} className="duty">
                <p className="verdict" data-verdict={o.verdict}>
                  {VERDICTS[o.verdict]}
                </p>
                <h3>{ruleTitle(o.ruleId)}</h3>
                {o.verdict !== "does-not-apply" && dutySide(o.ruleId) && (
                  <p className="label">{SIDE[dutySide(o.ruleId)!]}</p>
                )}
                <p>{own(o.reason, common.tail)}</p>
                {o.appliesFrom && (
                  <p className="muted small">From {day.format(new Date(o.appliesFrom))}</p>
                )}
                {o.missingFacts.filter((id) => !common.missing.includes(id)).map(ask)}
                {o.vendorQuestion && <p>Ask your vendor: “{o.vendorQuestion}”</p>}
                <details>
                  <summary>Sources</summary>
                  <ul>
                    {o.citations.map((id) => {
                      const source = provision(id);
                      return (
                        <li key={id}>
                          <a href={source?.sourceUrl} target="_blank" rel="noreferrer">
                            {source?.title ?? id}
                          </a>{" "}
                          <span className="muted">
                            ({source?.binding ? "binding" : "guidance"})
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              </li>
            ))}
          </ul>
        );
        // The long tail of rules that do not apply stays closed.
        return (
          <section key={verdict} className="group" data-verdict={verdict}>
            {verdict === "does-not-apply" ? (
              <details>
                <summary>
                  <h2>
                    {title} ({group.length})
                  </h2>
                </summary>
                {cards}
              </details>
            ) : (
              <>
                <h2>{title}</h2>
                {(common.tail.length > 0 || common.missing.length > 0) && (
                  <div className="common">
                    <p>
                      For all {group.length}: {common.tail.join(" ")}
                    </p>
                    {common.missing.map(ask)}
                  </div>
                )}
                {cards}
              </>
            )}
          </section>
        );
      })}
      <Report flow={flow} result={result} />
    </m.section>
  );
}
