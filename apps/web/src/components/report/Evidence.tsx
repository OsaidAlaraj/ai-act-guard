"use client";

import type { FullObligation } from "@aag/engine";
import { useMemo } from "react";
import { dutySide, factById, ruleTitle, type Flow } from "../../lib/flow";
import { Sources } from "../ReportBlock";
import { Button } from "../keel/Button";
import { VerdictDisc } from "../keel/VerdictDisc";
import { Glossed } from "./Gloss";
import { basisFor, sourceOf } from "./model";

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const SIDE = {
  provider: "Provider duty",
  deployer: "Deployer duty",
  importer: "Importer duty",
  distributor: "Distributor duty",
} as const;

/**
 * Evidence block B: what the page says on the left, what the rule says on the right, a small
 * pivot disc between. The pivot is decoration; the two headings and the hidden sentence carry
 * the relation for assistive tech.
 */
export function Evidence({
  flow,
  rule,
  onChange,
  id,
}: {
  flow: Flow;
  rule: FullObligation;
  onChange: (factId: string) => void;
  id: string;
}) {
  const basis = useMemo(() => basisFor(flow, rule.ruleId), [flow, rule.ruleId]);
  const source = useMemo(() => sourceOf(rule), [rule]);
  const side = rule.verdict !== "does-not-apply" ? dutySide(rule.ruleId) : undefined;
  const open = rule.missingFacts;
  const fromPage = basis.some((b) => b.quote);
  return (
    <section className="keel-evidence" id={id} aria-labelledby={`${id}-title`}>
      <h2 className="keel-label">Evidence</h2>
      <header>
        <h3 id={`${id}-title`}>{ruleTitle(rule.ruleId)}</h3>
        <VerdictDisc verdict={rule.verdict} />
      </header>
      {side && <p className="keel-muted">{SIDE[side]}</p>}
      {rule.verdict === "cannot-tell" && /\bAs its \w+\b/.test(rule.reason) && (
        <p className="keel-muted">Read any duty below as: if the rule covers you.</p>
      )}
      <p className="keel-why">
        <Glossed text={rule.reason} />
      </p>
      {rule.appliesFrom && (
        <p className="keel-muted">From {day.format(new Date(rule.appliesFrom))}</p>
      )}
      <div className="keel-two">
        <div className="keel-page">
          <h4 className="keel-label">{fromPage ? "What the page says" : "What you told us"}</h4>
          {basis.length === 0 && open.length === 0 && (
            <p className="keel-muted">No single answer decides this rule.</p>
          )}
          <ul>
            {basis.map((b) => (
              <li key={b.factId}>
                {b.quote ? (
                  <blockquote>
                    <mark>“{b.quote}”</mark>
                  </blockquote>
                ) : null}
                <p className="keel-muted">
                  {b.question} <b>{b.answer}</b>
                </p>
                <Button variant="secondary" onClick={() => onChange(b.factId)}>
                  Change answer
                </Button>
              </li>
            ))}
            {open.map((factId) => (
              <li key={factId} data-open>
                <p className="keel-muted">Still needed: {factById(factId)?.question ?? factId}</p>
                <Button variant="secondary" onClick={() => onChange(factId)}>
                  Answer it
                </Button>
              </li>
            ))}
          </ul>
        </div>
        <span className="keel-pivot" aria-hidden="true" />
        <div className="keel-law">
          <h4 className="keel-label">
            What the rule says
            {source && (
              <span className="keel-chip" data-binding={source.binding || undefined}>
                {source.binding ? "Binding source" : "Guidance"}
              </span>
            )}
          </h4>
          {source ? (
            <>
              {source.excerpt ? (
                <p>
                  <Glossed text={source.excerpt} />
                </p>
              ) : (
                <p className="keel-muted">Read the wording at the source.</p>
              )}
              <p className="keel-muted">
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>{" "}
                · legal knowledge base {source.version}
              </p>
            </>
          ) : (
            <p className="keel-muted">No provision is cited for this rule.</p>
          )}
        </div>
        <p className="sr-only">
          The words on the left are what this rule’s verdict rests on; the wording on the right is
          the provision it is read against.
        </p>
      </div>
      {rule.vendorQuestion && <p>Ask your vendor: “{rule.vendorQuestion}”</p>}
      <Sources ids={rule.citations} />
    </section>
  );
}
