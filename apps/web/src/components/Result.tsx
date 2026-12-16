"use client";

import {
  buildReport,
  type Block,
  type FullAssessmentResult,
  type FullObligation,
  type ReviewLevel,
  type StepVerdict,
} from "@aag/engine";
import { useEffect, useMemo, useRef, useState } from "react";
import { dutySide, factById, provision, ruleTitle, type Flow } from "../lib/flow";
import { reportInput } from "../lib/report-input";
import { own, shared } from "../lib/shared";
import { Radar } from "./Radar";
import { Report } from "./Report";
import { Tabs, type Tab } from "./Tabs";

const VERDICTS: Record<StepVerdict, string> = {
  applies: "● Applies",
  "does-not-apply": "○ Does not apply",
  "cannot-tell": "◐ Can’t tell yet",
};

const GROUPS: readonly (readonly [StepVerdict, string])[] = [
  ["applies", "Applies"],
  ["cannot-tell", "Still open"],
  ["does-not-apply", "Does not apply"],
];

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const REVIEW: Record<Exclude<ReviewLevel, "automatic">, string> = {
  "compliance-expert": "Have a compliance expert check this",
  lawyer: "Have a lawyer check this before you act",
};

const SIDE = { provider: "Provider duty", deployer: "Deployer duty" } as const;

/** How many to-dos show before "show all". */
const FIRST = 4;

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

/** Adds every finished result to the log the experts read; it never blocks the screen. */
function useAssessmentLog(flow: Flow) {
  useEffect(() => {
    const abort = new AbortController();
    void fetch("/api/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(flow),
      signal: abort.signal,
    }).catch(() => undefined);
    return () => abort.abort();
  }, [flow]);
}

const SENT = {
  sending: "Sending this to an expert…",
  sent: "Sent to an expert, with your answers, company and tool name, page address and quoted words.",
  failed: "This could not be sent to an expert. Download the report and share it yourself.",
} as const;

type Entry = Extract<Block, { type: "item" }>;

/** The report's next steps, short: what to do and by when. The rest opens on demand. */
function ToDo({ flow, result }: { flow: Flow; result: FullAssessmentResult }) {
  const [all, setAll] = useState(false);
  const steps = useMemo(() => {
    const date = new Date().toISOString().slice(0, 10);
    const sections = buildReport(reportInput(flow, result, date));
    const next = sections.find((s) => s.id === "next")!;
    // "First: have a lawyer check" is said in its own card.
    return next.blocks.filter((b): b is Entry => b.type === "item" && /^\d+\./.test(b.heading));
  }, [flow, result]);
  if (steps.length === 0) {
    const open = result.obligations.some((o) => o.verdict === "cannot-tell");
    return (
      <p className="muted">
        {open
          ? "No steps yet: answer the points under “Still open” first."
          : "Nothing to do on these answers."}
      </p>
    );
  }
  return (
    <>
      <ol className="rows">
        {(all ? steps : steps.slice(0, FIRST)).map((step) => {
          const when = step.lines.find((l) => l.startsWith("By when:"));
          return (
            <li key={step.heading}>
              <details>
                <summary>
                  <span>{step.heading.replace(/^\d+\.\s*/, "")}</span>
                  {when && <em>{when.replace(/^By when:\s*/, "").split(" (")[0]}</em>}
                </summary>
                {step.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </details>
            </li>
          );
        })}
      </ol>
      {steps.length > FIRST && (
        <button type="button" className="secondary" onClick={() => setAll(!all)}>
          {all ? "Show fewer" : `Show all ${steps.length}`}
        </button>
      )}
    </>
  );
}

function Rules({
  group,
  open,
  answered,
  onChange,
}: {
  group: readonly FullObligation[];
  open: boolean;
  answered: readonly string[];
  onChange: (id: string) => void;
}) {
  const common = open ? shared(group) : { tail: [], missing: [] };
  const ask = (id: string) => (
    <p key={id} className="missing">
      {factById(id)?.question ?? id}{" "}
      {answered.includes(id) && (
        <button type="button" className="secondary" onClick={() => onChange(id)}>
          Change answer
        </button>
      )}
    </p>
  );
  return (
    <>
      {(common.tail.length > 0 || common.missing.length > 0) && (
        <div className="common">
          {common.tail.length > 0 && (
            <p>
              For all {group.length}: {common.tail.join(" ")}
            </p>
          )}
          {common.missing.map(ask)}
        </div>
      )}
      <ul className="rows duties">
        {group.map((o) => (
          <li key={o.ruleId} id={`duty-${o.ruleId}`}>
            <details>
              <summary>
                <span>{ruleTitle(o.ruleId)}</span>
                <span className="verdict" data-verdict={o.verdict}>
                  {VERDICTS[o.verdict]}
                </span>
              </summary>
              {o.verdict !== "does-not-apply" && dutySide(o.ruleId) && (
                <p className="muted">{SIDE[dutySide(o.ruleId)!]}</p>
              )}
              <p>{own(o.reason, common.tail)}</p>
              {o.appliesFrom && <p className="muted">From {day.format(new Date(o.appliesFrom))}</p>}
              {o.missingFacts.filter((id) => !common.missing.includes(id)).map(ask)}
              {o.vendorQuestion && <p>Ask your vendor: “{o.vendorQuestion}”</p>}
              <p className="sources">
                Sources:{" "}
                {o.citations.map((id, i) => {
                  const source = provision(id);
                  return (
                    <span key={id}>
                      {i > 0 && "; "}
                      <a href={source?.sourceUrl} target="_blank" rel="noreferrer">
                        {source?.title ?? id}
                      </a>{" "}
                      ({source?.binding ? "binding" : "guidance"})
                    </span>
                  );
                })}
              </p>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Result({ flow, result, onChange, onAskExpert }: Props) {
  const { tool, order: answered } = flow;
  const level = result.review.level;
  const sent = useExpertQueue(flow, level !== "automatic");
  useAssessmentLog(flow);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const of = (verdict: StepVerdict) => result.obligations.filter((o) => o.verdict === verdict);

  const tabs: Tab[] = [
    { id: "todo", label: "What to do", content: <ToDo flow={flow} result={result} /> },
    ...GROUPS.map(([verdict, label]) => ({
      id: verdict,
      label,
      count: of(verdict).length,
      content: of(verdict).length ? (
        <Rules
          group={of(verdict)}
          open={verdict === "cannot-tell"}
          answered={answered}
          onChange={onChange}
        />
      ) : (
        <p className="muted">No rules here.</p>
      ),
    })),
    { id: "report", label: "Full report", content: <Report flow={flow} result={result} /> },
  ];
  const [active, setActive] = useState("todo");

  return (
    <section className="result swap">
      <header>
        <h1 ref={heading} tabIndex={-1}>
          What applies to {tool}
        </h1>
        <p className="muted">
          AI-generated indicative assessment, not legal advice. Legal content version{" "}
          {result.legalContentVersion}.
        </p>
      </header>
      <ul className="tallies" aria-label="Rules by outcome">
        {GROUPS.map(([verdict, label]) => (
          <li key={verdict} data-verdict={verdict}>
            <button
              type="button"
              onClick={() => {
                setActive(verdict);
                // The list sits below the chart: take the visitor to it.
                requestAnimationFrame(() =>
                  document.getElementById("result-tabs")?.scrollIntoView({
                    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                      ? "auto"
                      : "smooth",
                    block: "start",
                  }),
                );
              }}
            >
              <strong>{of(verdict).length}</strong>
              {label}
            </button>
          </li>
        ))}
      </ul>
      {level !== "automatic" ? (
        <aside className="box review" aria-label="Expert review">
          <h2>{REVIEW[level]}</h2>
          <details>
            <summary>Why ({result.review.fired.length})</summary>
            <ul>
              {result.review.fired.map((rule) => (
                <li key={rule.ruleId}>{rule.reason}</li>
              ))}
            </ul>
          </details>
          <p className="muted" role="status">
            {SENT[sent]}
          </p>
        </aside>
      ) : (
        <aside className="box" aria-label="Expert help">
          <h2>Want a person to look?</h2>
          <p className="muted">
            This sends your answers, company and tool name, page address and quoted words to an
            expert.
          </p>
          <button type="button" className="secondary" onClick={onAskExpert}>
            Talk to an expert
          </button>
        </aside>
      )}
      <div className="box">
        <h2>Where your tool meets the law</h2>
        <Radar obligations={result.obligations} />
      </div>
      <div className="box" id="result-tabs">
        <Tabs label="Your result" tabs={tabs} active={active} onSelect={setActive} />
      </div>
    </section>
  );
}
