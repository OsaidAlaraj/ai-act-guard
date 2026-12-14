"use client";

import { STEP_STATUS, type AssessmentResult, type StepVerdict } from "@aag/engine";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { STEP_NAMES, factById, provision, ruleTitle } from "../lib/flow";

const VERDICTS: Record<StepVerdict, string> = {
  applies: "● Applies",
  "does-not-apply": "○ Does not apply",
  "cannot-tell": "◐ Can’t tell yet",
};

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const SHORT: Readonly<Record<string, string>> = {
  Art4: "Art. 4",
  "50-4a": "50(4) media",
  "50-4b": "50(4) text",
};
const short = (id: string) => SHORT[id] ?? id.replace(/^(\d+)-(.+)$/, "$1($2)");

/** The duties around the tool. Decoration: the list below says the same in words. */
function Orbit({ result, tool }: { result: AssessmentResult; tool: string }) {
  const still = useReducedMotion();
  const places = result.obligations.map((o, i) => {
    const angle = (i / result.obligations.length) * 2 * Math.PI - Math.PI / 2;
    return { o, x: 50 + 38 * Math.cos(angle), y: 50 + 37 * Math.sin(angle) };
  });
  return (
    <div className="orbit" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {places.map(({ o, x, y }, i) => (
          <m.line
            key={o.ruleId}
            x1="50"
            y1="50"
            x2={x}
            y2={y}
            stroke="var(--line-strong)"
            vectorEffect="non-scaling-stroke"
            strokeDasharray={o.verdict === "applies" ? undefined : "4 6"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.7 }}
            transition={{ delay: still ? 0 : 0.2 + i * 0.08 }}
          />
        ))}
      </svg>
      <div className="node centre">{tool}</div>
      {places.map(({ o, x, y }, i) => (
        <m.div
          key={o.ruleId}
          className="node"
          data-verdict={o.verdict}
          style={{ left: `${x}%`, top: `${y}%` }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.25 + i * 0.08, type: "spring", stiffness: 260, damping: 20 }}
        >
          {short(o.ruleId)}
        </m.div>
      ))}
    </div>
  );
}

export function Result({ result, tool }: { result: AssessmentResult; tool: string }) {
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
      <Orbit result={result} tool={tool} />
      <ul className="duties">
        {result.obligations.map((o, i) => (
          <m.li
            key={o.ruleId}
            className="card"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 * i, duration: 0.7, ease: "easeOut" }}
          >
            <p className="verdict" data-verdict={o.verdict}>
              {VERDICTS[o.verdict]}
            </p>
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
