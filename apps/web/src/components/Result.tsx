"use client";

import { evaluateFullRules, type FullAssessmentResult } from "@aag/engine";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { factById, ruleTitle, screens, type Flow } from "../lib/flow";
import { keepsCopy, markSent, wasSent } from "../lib/check-id";
import { FlowWindow } from "./FlowWindow";
import { Logo } from "./Logo";
import { ExpertAsk, ResultProgress } from "./ResultProgress";
import { Report } from "./Report";
import { useChecklist } from "../lib/use-checklist";
import { Button } from "./keel/Button";
import { ReportScreen } from "./report/ReportScreen";

interface Props {
  flow: Flow;
  result: FullAssessmentResult;
  onChange: (id: string) => void;
  /** The random id of this check, kept in the browser. */
  check: string;
  onAskExpert: () => void;
  /** "Your answers" and "Start over", for the window's top bar. */
  actions: ReactNode;
}

/** Posts the flow with the check's id, so the server updates one case and one log row. */
const post = (url: string, body: object, signal?: AbortSignal) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? null,
  });

/** Sends the result to the experts when the person says so, and keeps a sent case up to date. */
function useExpertQueue(flow: Flow, check: string) {
  const [sent, setSent] = useState<"idle" | "sending" | "sent" | "failed">(() =>
    wasSent(check) ? "sending" : "idle",
  );
  useEffect(() => {
    if (!wasSent(check)) return;
    const abort = new AbortController();
    void post("/api/cases", { ...flow, check }, abort.signal).then(
      (response) => setSent(response.ok ? "sent" : "failed"),
      () => !abort.signal.aborted && setSent("failed"),
    );
    return () => abort.abort();
  }, [flow, check]);
  const send = async (extra: object) => {
    setSent("sending");
    const response = await post("/api/cases", { ...flow, check, ...extra }).catch(() => undefined);
    if (response?.ok) markSent(check);
    setSent(response?.ok ? "sent" : "failed");
    return Boolean(response?.ok);
  };
  return [sent, send] as const;
}

/** Adds a finished result to the log the experts read, unless the person turned that off. */
function useAssessmentLog(flow: Flow, check: string) {
  useEffect(() => {
    if (!keepsCopy()) return;
    const abort = new AbortController();
    void post("/api/log", { ...flow, check }, abort.signal).catch(() => undefined);
    return () => abort.abort();
  }, [flow, check]);
}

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
    <aside className="box callout" aria-label="One open question">
      <header>
        <Logo />
        <div>
          <p className="muted">One answer is holding everything back</p>
          <h2>{factById(first)?.question}</h2>
        </div>
        <Button variant="primary" onClick={() => onChange(first)}>
          Answer it
        </Button>
      </header>
      {would.length > 0 && (
        <div className="callout-more">
          <span className="muted">If the answer is yes, these would apply:</span>
          <ul className="chips">
            {would.map((o) => (
              <li key={o.ruleId}>{ruleTitle(o.ruleId)}</li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

export function Result({ flow, result, check, onChange, onAskExpert, actions }: Props) {
  const { tool, order: answered } = flow;
  const [sent, send] = useExpertQueue(flow, check);
  useAssessmentLog(flow, check);
  const askExpert = async (email: string) => {
    if (!(await send({ expertRequested: true, email }))) return false;
    onAskExpert();
    return true;
  };
  const [checklist, onChecklist, saved] = useChecklist(check);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  // Whether the Act covers the tool is said in words; it is not one more rule to count.
  const notAi = flow.answers.usesAi === "no";

  const disclaimer = (
    <p className="muted">Indicative assessment, not legal advice. AI-generated.</p>
  );
  const progress = (
    <ResultProgress
      result={result}
      answers={screens(answered).length}
      fromPage={flow.link !== ""}
    />
  );
  const ask = (
    <ExpertAsk
      result={result}
      sent={sent}
      onSend={() => void send({ send: true })}
      onAskExpert={askExpert}
    />
  );

  if (notAi) {
    return (
      <FlowWindow
        subject={flow.company ? `${tool} at ${flow.company}` : tool}
        where="Result"
        actions={actions}
        full
      >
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
              Change answer
            </button>
          </div>
          {progress}
          <details className="box">
            <summary>Full report and PDF</summary>
            <Report flow={flow} result={result} checklist={checklist} />
          </details>
          {ask}
        </section>
      </FlowWindow>
    );
  }

  return (
    <ReportScreen
      flow={flow}
      result={result}
      onChange={onChange}
      heading={heading}
      checklist={checklist}
      onChecklist={onChecklist}
      unsaved={!saved}
      actions={actions}
      above={<Blocked flow={flow} onChange={onChange} />}
      below={
        <div className="keel-below">
          {progress}
          <details className="box">
            <summary>Full report, section by section</summary>
            <Report flow={flow} result={result} checklist={checklist} />
          </details>
          {ask}
        </div>
      }
    />
  );
}
