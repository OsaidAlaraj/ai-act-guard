"use client";

import { STEP_STATUS, type AssessmentResult, type StepVerdict } from "@aag/engine";
import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { STEP_NAMES, factById, provision, ruleTitle } from "../lib/flow";

const VERDICTS: Record<StepVerdict, string> = {
  applies: "● Applies",
  "does-not-apply": "○ Does not apply",
  "cannot-tell": "◐ Can’t tell yet",
};

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

export function Result({ result }: { result: AssessmentResult }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const skipped = result.steps.filter((s) => STEP_STATUS[s.step] === "not-assessed");

  return (
    <section>
      <h1 ref={heading} tabIndex={-1}>
        Your result
      </h1>
      <p className="muted">
        Indicative assessment, not legal advice. Legal content version {result.legalContentVersion}.
      </p>
      <ul className="duties">
        {result.obligations.map((o, i) => (
          <m.li
            key={o.ruleId}
            className="card"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 * i, duration: 0.7, ease: "easeOut" }}
          >
            <p className="verdict">{VERDICTS[o.verdict]}</p>
            <h2>{ruleTitle(o.ruleId)}</h2>
            <p>{o.reason}</p>
            {o.appliesFrom && (
              <p className="muted">Applies from {day.format(new Date(o.appliesFrom))}</p>
            )}
            {o.missingFacts.length > 0 && (
              <p className="muted">
                Still needed: {o.missingFacts.map((id) => factById(id)?.question ?? id).join(" ")}
              </p>
            )}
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
                      <span className="muted">({source?.binding ? "binding" : "guidance"})</span>
                    </li>
                  );
                })}
              </ul>
            </details>
          </m.li>
        ))}
      </ul>
      {skipped.length > 0 && (
        <p className="muted" style={{ marginTop: 16 }}>
          Not assessed in this version: {skipped.map((s) => STEP_NAMES[s.step]).join(", ")}
        </p>
      )}
    </section>
  );
}
