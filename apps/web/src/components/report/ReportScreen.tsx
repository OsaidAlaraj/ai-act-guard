"use client";

import type { FullAssessmentResult, FullObligation, FullRuleId, StepVerdict } from "@aag/engine";
import { useMemo, useState, type ReactNode, type Ref } from "react";
import { ruleTitle, type Flow } from "../../lib/flow";
import { downloadReport } from "../Report";
import { Button } from "../keel/Button";
import { GlassWindow, ShellTabs } from "../keel/Shell";
import { Tally } from "../keel/Tally";
import { VerdictDisc } from "../keel/VerdictDisc";
import { VERDICT_ORDER, VERDICT_WORD } from "../keel/verdict";
import { Evidence } from "./Evidence";
import { LANES, countedRules, firstSelected, headline, oneLine, tasksOf, type Task } from "./model";

import "../../app/keel-report.css";

const SCOPE_WORDS: Record<StepVerdict, string> = {
  applies: "The AI Act covers this tool.",
  "does-not-apply": "On your answers, the AI Act does not cover this tool.",
  "cannot-tell": "We can’t tell yet whether the AI Act covers this tool.",
};

function RuleList({
  rules,
  selected,
  onSelect,
}: {
  rules: readonly FullObligation[];
  selected: FullRuleId | undefined;
  onSelect: (id: FullRuleId) => void;
}) {
  const [showNo, setShowNo] = useState(false);
  return (
    <div className="keel-rules">
      {VERDICT_ORDER.map((verdict) => {
        const group = rules.filter((o) => o.verdict === verdict);
        if (group.length === 0) return null;
        const folded =
          verdict === "does-not-apply" && !showNo && !group.some((o) => o.ruleId === selected);
        return (
          <section key={verdict} aria-labelledby={`rules-${verdict}`}>
            <h3 className="keel-label" id={`rules-${verdict}`}>
              {VERDICT_WORD[verdict]} ({group.length})
            </h3>
            {verdict === "does-not-apply" && (
              <Button
                variant="secondary"
                aria-expanded={!folded}
                onClick={() => setShowNo(!showNo)}
              >
                {folded ? "Show these rules" : "Hide these rules"}
              </Button>
            )}
            {!folded && (
              <ul>
                {group.map((o) => (
                  <li key={o.ruleId}>
                    <button
                      type="button"
                      className="keel-rule"
                      aria-current={o.ruleId === selected ? "true" : undefined}
                      aria-controls="rule-evidence"
                      onClick={() => onSelect(o.ruleId)}
                    >
                      <span className="keel-rule-text">
                        <b>{ruleTitle(o.ruleId)}</b>
                        {o.ruleId === selected && <small>{oneLine(o.reason)}</small>}
                      </span>
                      <VerdictDisc verdict={o.verdict} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Todo({ tasks, open }: { tasks: readonly Task[]; open: boolean }) {
  if (tasks.length === 0) {
    return (
      <p className="keel-muted">
        {open
          ? "No steps yet: answer the points under “Can’t tell yet” first."
          : "Nothing to do on these answers."}
      </p>
    );
  }
  return (
    <div className="keel-board">
      {LANES.map((lane) => {
        const inLane = tasks.filter((t) => t.lane === lane);
        return (
          <section key={lane} aria-labelledby={`lane-${lane}`}>
            <h3 className="keel-label" id={`lane-${lane}`}>
              {lane}
            </h3>
            {inLane.length === 0 ? (
              <p className="keel-muted">Nothing here.</p>
            ) : (
              <ol>
                {inLane.map((t) => (
                  <li key={t.title} className="keel-task">
                    {t.because && <small>{t.because}</small>}
                    <b>{t.title}</b>
                    <span className="keel-muted">{t.who}</span>
                    <span className="keel-task-foot">
                      {t.due && <span>{t.due}</span>}
                      <span>{t.effort}</span>
                    </span>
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

/** The report in the glass window: tally, rules, evidence block B, to-do list, PDF. */
export function ReportScreen({
  flow,
  result,
  onChange,
  heading,
  below,
}: {
  flow: Flow;
  result: FullAssessmentResult;
  onChange: (factId: string) => void;
  heading: Ref<HTMLHeadingElement>;
  /** Whatever sits under the report inside the panel: open question, progress, full report. */
  below: ReactNode;
}) {
  const rules = useMemo(() => countedRules(result), [result]);
  const scope = result.obligations.find((o) => o.ruleId === "2-scope")!.verdict;
  const [tab, setTab] = useState("rules");
  const [picked, setPicked] = useState<FullRuleId>();
  const selected = picked ?? firstSelected(rules);
  const rule = rules.find((o) => o.ruleId === selected);
  const tasks = useMemo(() => tasksOf(flow, result), [flow, result]);
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  const hasOpen = rules.some((o) => o.verdict === "cannot-tell");
  const who = flow.company ? `${flow.tool}, ${flow.company}` : flow.tool;

  return (
    <div className="keel-stage keel-stage--inline keel-report">
      <GlassWindow
        rail={{
          label: "Report",
          items: [
            { id: "home", label: "Front page", href: "/", icon: "home" },
            { id: "report", label: "This report", href: "#report", icon: "doc", current: true },
          ],
        }}
        bar={
          <>
            Assessments <span aria-hidden="true">›</span> <b>{who}</b>
            <div className="keel-bar-actions">
              <Button
                variant="primary"
                aria-busy={pdf === "making"}
                disabled={pdf === "making"}
                onClick={() => {
                  setPdf("making");
                  downloadReport(flow).then(
                    () => setPdf("idle"),
                    () => setPdf("failed"),
                  );
                }}
              >
                Download PDF
              </Button>
            </div>
          </>
        }
      >
        <header className="keel-hd">
          <div>
            <p className="keel-label">Indicative assessment, not legal advice. AI-generated.</p>
            <h1 className="keel-headline" ref={heading} tabIndex={-1}>
              {headline(rules, flow.tool)}
            </h1>
            <p className="keel-muted">{SCOPE_WORDS[scope]}</p>
          </div>
          <Tally verdicts={rules.map((o) => o.verdict)} />
        </header>
        {pdf === "failed" && (
          <p className="error" role="alert">
            The PDF could not be made. Try again.
          </p>
        )}
        <span className="sr-only" role="status">
          {pdf === "making" ? "Making the PDF" : ""}
        </span>
        <ShellTabs
          label="Report"
          active={tab}
          onSelect={setTab}
          tabs={[
            {
              id: "rules",
              label: "Rules",
              count: rules.length,
              content: (
                <div className="keel-cols">
                  <div>
                    <a className="keel-skip" href="#rule-evidence">
                      Skip to the evidence for the selected rule
                    </a>
                    <h2 className="keel-label">Rules</h2>
                    <RuleList rules={rules} selected={selected} onSelect={setPicked} />
                  </div>
                  {rule && (
                    <div className="keel-side">
                      <Evidence
                        key={rule.ruleId}
                        id="rule-evidence"
                        flow={flow}
                        rule={rule}
                        onChange={onChange}
                      />
                    </div>
                  )}
                </div>
              ),
            },
            {
              id: "todo",
              label: "To do",
              count: tasks.length,
              content: (
                <div className="keel-todo">
                  <h2 className="keel-label">To do</h2>
                  <Todo tasks={tasks} open={hasOpen} />
                </div>
              ),
            },
          ]}
        />
        {below}
      </GlassWindow>
    </div>
  );
}
