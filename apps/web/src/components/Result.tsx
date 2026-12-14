"use client";

import type { FullAssessmentResult, FullObligation, ReviewLevel, StepVerdict } from "@aag/engine";
import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { dutySide, factById, provision, ruleTitle, type Flow } from "../lib/flow";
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
}

export function Result({ flow, result, onChange }: Props) {
  const { tool, order: answered } = flow;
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
        </aside>
      )}
      {/* The star shows what needs attention; the rest is listed below. */}
      <Octagram obligations={ordered.filter((o) => o.verdict !== "does-not-apply")} tool={tool} />
      {GROUPS.map(([verdict, title]) => {
        const group = ordered.filter((o) => o.verdict === verdict);
        if (group.length === 0) return null;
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
                <p>{o.reason}</p>
                {o.appliesFrom && (
                  <p className="muted small">From {day.format(new Date(o.appliesFrom))}</p>
                )}
                {o.missingFacts.map((id) => (
                  <p key={id} className="missing">
                    {factById(id)?.question ?? id}{" "}
                    {answered.includes(id) && (
                      <button type="button" className="quiet" onClick={() => onChange(id)}>
                        Answer this
                      </button>
                    )}
                  </p>
                ))}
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
