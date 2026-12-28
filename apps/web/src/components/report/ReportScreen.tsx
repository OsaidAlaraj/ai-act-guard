"use client";

import {
  openQuestionLines,
  openQuestions,
  type ChecklistAnswer,
  type ChecklistAnswerMap,
  type FullAssessmentResult,
  type FullObligation,
  type FullRuleId,
} from "@aag/engine";
import { useMemo, useState, type ReactNode, type Ref } from "react";
import { calendarFile, saveCalendar } from "../../lib/calendar";
import { ruleTitle, type Flow } from "../../lib/flow";
import { reportSections } from "../../lib/report-input";
import { downloadReport } from "../Report";
import { Button } from "../keel/Button";
import { FlowWindow } from "../FlowWindow";
import { ShellTabs } from "../keel/Shell";
import { Tally } from "../keel/Tally";
import { VerdictDisc } from "../keel/VerdictDisc";
import { VERDICT_ORDER, VERDICT_WORD } from "../keel/verdict";
import { Evidence } from "./Evidence";
import { useSaveReport } from "./SaveReport";
import { ChecklistView, GuideView } from "./Guide";
import {
  LANES,
  SCOPE_WORDS,
  checklistOf,
  countedRules,
  openingRule,
  sharedOpening,
  headline,
  oneLine,
  tasksOf,
  type Task,
} from "./model";
import { GetHelp, useAccountStatus } from "./GetHelp";

import "../../app/keel-report.css";

/** Under "Can’t tell yet": which question to answer, and which rules it settles. */
function OpenQuestions({ flow, onChange }: { flow: Flow; onChange: (factId: string) => void }) {
  const groups = useMemo(() => openQuestions(flow.answers), [flow.answers]);
  if (groups.length === 0) return null;
  return (
    <details className="keel-open-questions">
      <summary>Questions that could settle some of these</summary>
      <p className="keel-muted">The others need a lawyer or more facts; see each rule’s reason.</p>
      <ul>
        {groups.map((g) => (
          <li key={g.factId}>
            <p id={`open-${g.factId}`}>
              <b>{g.question}</b>
            </p>
            {openQuestionLines(g, ruleTitle).map((line) => (
              <p key={line} className="keel-muted">
                {line}
              </p>
            ))}
            {/* Only a question that was put to the person can be opened again. */}
            {flow.order.includes(g.factId) && (
              <Button
                variant="secondary"
                aria-describedby={`open-${g.factId}`}
                onClick={() => onChange(g.factId)}
              >
                Answer it
              </Button>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function RuleList({
  rules,
  selected,
  onSelect,
  openHelp,
}: {
  /** What sits under the "Can’t tell yet" heading. */
  openHelp: ReactNode;
  rules: readonly FullObligation[];
  selected: FullRuleId | undefined;
  onSelect: (id: FullRuleId) => void;
}) {
  // With nothing but rules that don’t apply, folding them would leave the column empty.
  const [showNo, setShowNo] = useState(() => rules.every((o) => o.verdict === "does-not-apply"));
  const [touched, setTouched] = useState(false);
  const shared = sharedOpening(rules.filter((o) => o.verdict === "cannot-tell"));
  return (
    <div className="keel-rules">
      {VERDICT_ORDER.map((verdict) => {
        const group = rules.filter((o) => o.verdict === verdict);
        if (group.length === 0) return null;
        const folded =
          verdict === "does-not-apply" &&
          !showNo &&
          !(touched && group.some((o) => o.ruleId === selected));
        return (
          <section key={verdict} aria-labelledby={`rules-${verdict}`}>
            <h3 className="keel-label" id={`rules-${verdict}`}>
              {VERDICT_WORD[verdict]} ({group.length})
            </h3>
            {verdict === "cannot-tell" && openHelp}
            {verdict === "cannot-tell" && shared && (
              <p className="keel-muted">
                {shared.count} of these wait on the same point: {shared.sentence}
              </p>
            )}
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
                      onClick={() => {
                        setTouched(true);
                        onSelect(o.ruleId);
                      }}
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

export function Todo({
  tasks,
  open,
  renderHelp,
}: {
  tasks: readonly Task[];
  open: boolean;
  /** The "Get help" action of one to-do, when accounts are open (T-047). */
  renderHelp?: ((task: Task) => ReactNode) | undefined;
}) {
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
        if (inLane.length === 0) return null;
        return (
          <section key={lane} aria-labelledby={`lane-${lane}`}>
            <h3 className="keel-label" id={`lane-${lane}`}>
              {lane}
            </h3>
            <ol>
              {inLane.map((t) => (
                <li key={t.title} className="keel-task">
                  {t.because && <small>{t.because}</small>}
                  <b>{t.title}</b>
                  <span className="keel-muted">{t.who}</span>
                  <span className="keel-task-foot">
                    {t.due && <span>{t.due}</span>}
                    <span>Effort: {t.effort}</span>
                  </span>
                  {t.guide && <GuideView guide={t.guide} templates={t.templates} />}
                  {/* Slot for the "Get help" action (T-047): it goes here, inside this card. */}
                  <div data-slot="get-help">{renderHelp?.(t)}</div>
                </li>
              ))}
            </ol>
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
  actions,
  above,
  below,
  checklist = {},
  onChecklist = () => undefined,
  unsaved = false,
}: {
  flow: Flow;
  result: FullAssessmentResult;
  onChange: (factId: string) => void;
  heading: Ref<HTMLHeadingElement>;
  /** Buttons for the window's top bar, beside the PDF. */
  actions?: ReactNode;
  /** What has to be seen before the rules: the one answer holding everything back. */
  above?: ReactNode;
  /** Whatever sits under the report inside the panel: progress, full report, the expert. */
  below: ReactNode;
  /** The customer's own vendor-checklist answers, kept by the caller (session or account). */
  checklist?: ChecklistAnswerMap;
  onChecklist?: (id: string, answer: ChecklistAnswer | undefined) => void;
  /** True when the last save of an answer failed. */
  unsaved?: boolean;
}) {
  const rules = useMemo(() => countedRules(result), [result]);
  const scope = result.obligations.find((o) => o.ruleId === "2-scope")!.verdict;
  const [tab, setTab] = useState("rules");
  const [picked, setPicked] = useState<FullRuleId>();
  const selected = picked ?? openingRule(result);
  const rule = result.obligations.find((o) => o.ruleId === selected);
  const tasks = useMemo(() => tasksOf(flow, result), [flow, result]);
  const vendor = useMemo(() => checklistOf(flow, result, checklist), [flow, result, checklist]);
  // The calendar file is read off the report's own timeline; none when it shows no date.
  const dates = useMemo(() => {
    const today = new Date();
    const sections = reportSections(flow, result, today.toISOString().slice(0, 10));
    return calendarFile(sections, flow.tool, today);
  }, [flow, result]);
  const [pdf, setPdf] = useState<"idle" | "making" | "failed">("idle");
  const hasOpen = rules.some((o) => o.verdict === "cannot-tell");
  function startPdf() {
    setPdf("making");
    downloadReport(flow, checklist).then(
      () => setPdf("idle"),
      () => setPdf("failed"),
    );
  }
  const keep = useSaveReport(flow, startPdf);
  const account = useAccountStatus();

  return (
    <FlowWindow
      subject={flow.company ? `${flow.tool} at ${flow.company}` : flow.tool}
      where="Result"
      full
      actions={actions}
    >
      <div className="keel-report">
        <header className="keel-hd">
          <div>
            <h1 className="keel-headline" ref={heading} tabIndex={-1}>
              {headline(rules, flow.tool)}
            </h1>
            <p className="keel-muted">
              {SCOPE_WORDS[scope]} Indicative assessment, not legal advice. AI-generated.
            </p>
          </div>
          <Tally verdicts={rules.map((o) => o.verdict)} marks />
          <div className="keel-hd-actions">
            <Button
              variant="primary"
              aria-busy={pdf === "making"}
              disabled={pdf === "making"}
              onClick={() => {
                if (!keep.intercept()) startPdf();
              }}
            >
              Download PDF
            </Button>
            {dates && (
              <Button variant="secondary" onClick={() => saveCalendar(dates, flow.tool)}>
                Add dates to calendar
              </Button>
            )}
          </div>
        </header>
        {pdf === "failed" && (
          <p className="error" role="alert">
            The PDF could not be made. Try again.
          </p>
        )}
        <span className="sr-only" role="status">
          {pdf === "making" ? "Making the PDF" : ""}
        </span>
        {keep.node}
        {above}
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
                    <RuleList
                      rules={rules}
                      selected={selected}
                      onSelect={setPicked}
                      openHelp={<OpenQuestions flow={flow} onChange={onChange} />}
                    />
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
                  <Todo
                    tasks={tasks}
                    open={hasOpen}
                    renderHelp={
                      account?.open
                        ? (task) => (
                            <GetHelp
                              flow={flow}
                              titles={tasks.map((t) => t.title)}
                              title={task.title}
                              signedIn={account.email != null}
                            />
                          )
                        : undefined
                    }
                  />
                </div>
              ),
            },
            ...(vendor.lists.length > 0
              ? [
                  {
                    id: "checklist",
                    label: "Vendor checklist",
                    count: vendor.lists.length,
                    content: (
                      <div className="keel-todo">
                        <h2 className="keel-label">Vendor checklist</h2>
                        <ChecklistView
                          notes={vendor.notes}
                          lists={vendor.lists}
                          answers={checklist}
                          onAnswer={onChecklist}
                          unsaved={unsaved}
                        />
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
        {below}
      </div>
    </FlowWindow>
  );
}
