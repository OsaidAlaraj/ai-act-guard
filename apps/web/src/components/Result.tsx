"use client";

import {
  buildReport,
  type Block,
  type FullAssessmentResult,
  type FullObligation,
  type StepVerdict,
} from "@aag/engine";
import { useEffect, useMemo, useRef, useState } from "react";
import { dutySide, factById, provision, ruleTitle, type Flow } from "../lib/flow";
import { reportInput } from "../lib/report-input";
import { own, shared } from "../lib/shared";
import { Donuts } from "./Donuts";
import { ResultProgress } from "./ResultProgress";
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

const SIDE = { provider: "Provider duty", deployer: "Deployer duty" } as const;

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

type Entry = Extract<Block, { type: "item" }>;

const LANES = ["Now", "Next 12 months", "Later"] as const;

/** Which lane a to-do falls in, from its "By when" line: now, within a year, or later. */
function laneOf(when: string, today: Date): { lane: (typeof LANES)[number]; label: string } {
  const date = when.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (!date || /^(now|as soon)/i.test(when)) return { lane: "Now", label: "Now" };
  const from = new Date(`${date}T00:00:00Z`);
  const year = new Date(today);
  year.setUTCFullYear(year.getUTCFullYear() + 1);
  return {
    lane: from <= year ? "Next 12 months" : "Later",
    label: `By ${day.format(from)}`,
  };
}

/** The report's next steps as three lanes: what to do now, within a year, and later. */
function Board({ flow, result }: { flow: Flow; result: FullAssessmentResult }) {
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
  const today = new Date();
  const cards = steps.map((step) => {
    const line = (prefix: string) =>
      step.lines
        .find((l) => l.startsWith(prefix))
        ?.slice(prefix.length)
        .trim() ?? "";
    const { lane, label } = laneOf(line("By when:"), today);
    return {
      step,
      lane,
      label,
      who: line("Who:"),
      effort: line("Rough effort:"),
      because: line("Because of:"),
    };
  });
  return (
    <div className="board">
      {LANES.map((lane) => {
        const inLane = cards.filter((c) => c.lane === lane);
        return (
          <section key={lane} aria-label={lane} data-empty={inLane.length === 0 || undefined}>
            <h3>{lane}</h3>
            {inLane.length === 0 ? (
              <p className="muted">Nothing here.</p>
            ) : (
              <ol>
                {inLane.map((c) => (
                  <li key={c.step.heading}>
                    <b title={c.step.heading.replace(/^\d+\.\s*/, "")}>
                      {c.step.heading.replace(/^\d+\.\s*/, "")}
                    </b>
                    <span className="who">{c.who}</span>
                    <span className="tags">
                      {lane !== "Now" && <em>{c.label}</em>}
                      <em>{c.effort}</em>
                    </span>
                    {c.because && <span className="because">{c.because}</span>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        );
      })}
    </div>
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
  const [active, setActive] = useState<string>(GROUPS[0]![0]);

  return (
    <section className="result swap">
      <header>
        <h1 ref={heading} tabIndex={-1}>
          What applies to {tool}
        </h1>
        <p className="muted">
          Indicative assessment, not legal advice. AI-generated. Legal content version{" "}
          {result.legalContentVersion}.
        </p>
      </header>
      <ResultProgress
        result={result}
        answers={answered.length}
        fromPage={flow.link !== ""}
        sent={sent}
        onAskExpert={onAskExpert}
      />
      <div className="box">
        <h2>Where your tool meets the law</h2>
        <Donuts obligations={result.obligations} />
      </div>
      <div className="box">
        <h2>What to do, by when</h2>
        <Board flow={flow} result={result} />
      </div>
      <div className="box" id="result-tabs">
        <Tabs label="Your result" tabs={tabs} active={active} onSelect={setActive} />
      </div>
    </section>
  );
}
