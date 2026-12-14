"use client";

import {
  STEP_STATUS,
  type AssessmentResult,
  type ObligationResult,
  type StepVerdict,
} from "@aag/engine";
import * as m from "motion/react-m";
import { useEffect, useRef } from "react";
import { STEP_NAMES, factById, provision, ruleTitle } from "../lib/flow";
import { Octagram } from "./Octagram";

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

function summary(obligations: readonly ObligationResult[]): string {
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
  result: AssessmentResult;
  tool: string;
  /** Facts the person answered, so an open verdict can lead back to the question. */
  answered: readonly string[];
  onChange: (id: string) => void;
}

export function Result({ result, tool, answered, onChange }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const skipped = result.steps.filter((s) => STEP_STATUS[s.step] === "not-assessed");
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
        Indicative assessment, not legal advice. Legal content version {result.legalContentVersion}.
      </p>
      <Octagram obligations={ordered} tool={tool} />
      {GROUPS.map(([verdict, title]) => {
        const group = ordered.filter((o) => o.verdict === verdict);
        if (group.length === 0) return null;
        return (
          <section key={verdict} className="group" data-verdict={verdict}>
            <h2>{title}</h2>
            <ul className="duties">
              {group.map((o) => (
                <li key={o.ruleId} id={`duty-${o.ruleId}`} className="duty">
                  <p className="verdict" data-verdict={o.verdict}>
                    {VERDICTS[o.verdict]}
                  </p>
                  <h3>{ruleTitle(o.ruleId)}</h3>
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
          </section>
        );
      })}
      {skipped.length > 0 && (
        <p className="muted small">
          Not assessed in this version: {skipped.map((s) => STEP_NAMES[s.step]).join(", ")}
        </p>
      )}
    </m.section>
  );
}
