"use client";

import {
  evaluateFullRules,
  type Block,
  type FullAssessmentResult,
  type FullObligation,
  type StepVerdict,
} from "@aag/engine";
import { useEffect, useMemo, useRef, useState } from "react";
import { dutySide, factById, provision, ruleTitle, screens, type Flow } from "../lib/flow";
import { reportSections } from "../lib/report-input";
import { markSent, wasSent } from "../lib/check-id";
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
  /** The random id of this check, kept in the browser. */
  check: string;
  onAskExpert: () => void;
}

/** Posts the flow with the check's id, so the server updates one case and one log row. */
const post = (url: string, body: object, signal?: AbortSignal) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? null,
  });

/** Sends a result that needs an expert to their queue, and says whether it arrived. */
function useExpertQueue(flow: Flow, check: string, needed: boolean) {
  const [sent, setSent] = useState<"sending" | "sent" | "failed">("sending");
  useEffect(() => {
    // A case sent earlier is brought up to date even when it no longer needs an expert.
    if (!needed && !wasSent(check)) return;
    const abort = new AbortController();
    void post("/api/cases", { ...flow, check }, abort.signal).then(
      (response) => {
        if (response.ok) markSent(check);
        setSent(response.ok ? "sent" : "failed");
      },
      () => !abort.signal.aborted && setSent("failed"),
    );
    return () => abort.abort();
  }, [flow, check, needed]);
  return sent;
}

/** Adds every finished result to the log the experts read; it never blocks the screen. */
function useAssessmentLog(flow: Flow, check: string) {
  useEffect(() => {
    const abort = new AbortController();
    void post("/api/log", { ...flow, check }, abort.signal).catch(() => undefined);
    return () => abort.abort();
  }, [flow, check]);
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
    const sections = reportSections(flow, result, date);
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

const SCOPE_WORDS: Record<StepVerdict, string> = {
  applies: "The AI Act covers this tool.",
  "does-not-apply": "On your answers, the AI Act does not cover this tool.",
  "cannot-tell": "We can’t tell yet whether the AI Act covers this tool.",
};

/** The questions every rule waits on: without them nothing can be settled. */
const BLOCKING = ["usesAi", "euLink"] as const;

/** When one "I don't know" holds everything back: which one, and what a yes would bring. */
function Blocked({ flow, onChange }: { flow: Flow; onChange: (id: string) => void }) {
  const unknown = BLOCKING.filter((id) => flow.answers[id] === "unknown");
  const first = unknown[0];
  if (!first) return null;
  const yes = Object.fromEntries(unknown.map((id) => [id, "yes"]));
  const would = evaluateFullRules({ ...flow.answers, ...yes }).filter(
    (o) => o.ruleId !== "2-scope" && o.verdict === "applies",
  );
  return (
    <aside className="box blocked" aria-label="One open question">
      <h2>One answer is holding everything back</h2>
      <p>{factById(first)?.question}</p>
      <button type="button" className="primary" onClick={() => onChange(first)}>
        Answer it
      </button>
      {would.length > 0 && (
        <>
          <p className="muted">If the answer is yes, these would apply:</p>
          <ul>
            {would.map((o) => (
              <li key={o.ruleId}>{ruleTitle(o.ruleId)}</li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

export function Result({ flow, result, check, onChange, onAskExpert }: Props) {
  const { tool, order: answered } = flow;
  const level = result.review.level;
  const sent = useExpertQueue(flow, check, level !== "automatic");
  useAssessmentLog(flow, check);
  const askExpert = async (email: string) => {
    const body = { ...flow, expertRequested: true, check, email };
    const response = await post("/api/cases", body).catch(() => undefined);
    if (!response?.ok) return false;
    markSent(check);
    onAskExpert();
    return true;
  };
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  // Whether the Act covers the tool is said in words; it is not one more rule to count.
  const rules = result.obligations.filter((o) => o.ruleId !== "2-scope");
  const scope = result.obligations.find((o) => o.ruleId === "2-scope")!.verdict;
  const notAi = flow.answers.usesAi === "no";
  const of = (verdict: StepVerdict) => rules.filter((o) => o.verdict === verdict);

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

  const disclaimer = (
    <p className="muted">
      Indicative assessment, not legal advice. AI-generated. Legal content version{" "}
      {result.legalContentVersion}.
    </p>
  );
  const progress = (
    <ResultProgress
      result={result}
      answers={screens(answered).length}
      fromPage={flow.link !== ""}
      sent={sent}
      onAskExpert={askExpert}
    />
  );

  if (notAi) {
    return (
      <section className="result swap">
        <header>
          <h1 ref={heading} tabIndex={-1}>
            The AI Act does not cover {tool}
          </h1>
          {disclaimer}
        </header>
        <div className="box">
          <p>
            You said it only follows fixed rules a person wrote. If it learns from data or writes
            its own replies, change that answer.
          </p>
          <button type="button" className="secondary" onClick={() => onChange("usesAi")}>
            Change that answer
          </button>
        </div>
        {progress}
        <details className="box">
          <summary>Full report and PDF</summary>
          <Report flow={flow} result={result} />
        </details>
      </section>
    );
  }

  return (
    <section className="result swap">
      <header>
        <h1 ref={heading} tabIndex={-1}>
          What applies to {tool}
        </h1>
        <p className="scope">{SCOPE_WORDS[scope]}</p>
        {disclaimer}
      </header>
      <Blocked flow={flow} onChange={onChange} />
      {progress}
      <div className="box">
        <h2>What to do, by when</h2>
        <Board flow={flow} result={result} />
      </div>
      <div className="box" id="result-tabs">
        <Tabs label="Your result" tabs={tabs} active={active} onSelect={setActive} />
      </div>
      <div className="box">
        <h2>Where your tool meets the law</h2>
        <Donuts obligations={rules} />
      </div>
    </section>
  );
}
