"use client";
// The answer: the ring and one sentence first, then rules, to-dos, vendor questions, the full report and a person.
import { calendarFile, saveCalendar } from "../lib/calendar";
import type { ReactNode, Ref, ChangeEvent, FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type ChecklistAnswer,
  type ChecklistAnswerMap,
  ANSWER_LABEL,
  ANSWER_MEANING,
  ANSWER_NOTE,
  CHECKLIST_ANSWERS,
  evaluateFullRules,
  openQuestions,
  type Block,
  type FullAssessmentResult,
  type FullObligation,
  type ReportSection,
} from "@aag/engine";
import {
  LANES,
  SCOPE_WORDS,
  basisFor,
  checklistOf,
  countedRules,
  headline,
  openingRule,
  sharedOpening,
  sortRules,
  sourceOf,
  splitGlossed,
  tasksOf,
  type ChecklistBlock,
  type GuideBlock,
  type Task,
  type TemplateBlock,
} from "./report/model";
import { dutySide, factById, provision, ruleTitle, type Flow } from "../lib/flow";
import { reportSections } from "../lib/report-input";
import { readable } from "../lib/report-view";
import { sourceLabel } from "../lib/source-label";
import { HELP_COPY, HELP_FILE_MB, HELP_OTHER } from "../lib/help";
import {
  downloadPdf,
  logResult,
  refreshSentCase,
  saveReport,
  sendCase,
  sendHelp,
  useAccountStatus,
  type SaveOutcome,
} from "../lib/result-transport";
import { useChecklist } from "../lib/use-checklist";
import { fileProblem } from "./help/problems";
import { marksOf } from "../brightline/words";
import { checkId, wasSent } from "../lib/check-id";
import { long } from "../brightline/dates";
import { FAMILIES, shortTitle } from "../brightline/families";
import { Glow } from "../brightline/glow";
import { Icon, type IconName } from "../brightline/icons";
import { Dial } from "../brightline/ring";
import {
  Btn,
  CopyText,
  Dialog,
  Fault,
  Field,
  IconBtn,
  Mark,
  Says,
  Tabs,
  useCall,
  useWide,
  toast,
} from "../brightline/ui";
import { WORD, many, type Verdict } from "../brightline/words";

const count = (rules: readonly FullObligation[], v: Verdict) =>
  rules.filter((o) => o.verdict === v).length;
const today = () => new Date().toISOString().slice(0, 10);
const Out = ({ id }: { id: string }) => {
  const p = provision(id);
  return p ? (
    <a className="cite" href={p.sourceUrl} target="_blank" rel="noreferrer">
      {sourceLabel(p.title)}
    </a>
  ) : null;
};
export const Cites = ({ ids }: { ids: readonly string[] }) =>
  ids.length ? (
    <p className="cites">
      {ids.map((i) => (
        <Out key={i} id={i} />
      ))}
    </p>
  ) : null;
/** Makes and saves the PDF, says so when it is done, and is never so quick that its loading state only flashes. */
export const savePdf = async (...a: Parameters<typeof pdfOf>) => {
  await Promise.all([pdfOf(...a), new Promise((r) => setTimeout(r, 1000))]);
  toast("Your PDF is ready.");
};
async function pdfOf(
  flow: Flow,
  _result: FullAssessmentResult,
  checklist: ChecklistAnswerMap = {},
) {
  await downloadPdf(flow, checklist);
}

/* ---------- rules ---------- */
function Glossed({ text }: { text: string }) {
  return (
    <>
      {splitGlossed(text).map((p, i) =>
        typeof p === "string" ? (
          p
        ) : (
          <details className="gloss" key={i}>
            <summary>{p.term}</summary>
            <span>
              <b>{p.label}</b> {p.text}
            </span>
          </details>
        ),
      )}
    </>
  );
}
function Evidence({
  flow,
  rule,
  onChange,
}: {
  flow: Flow;
  rule: FullObligation;
  onChange: (id: string) => void;
}) {
  const basis = useMemo(() => basisFor(flow, rule.ruleId), [flow, rule.ruleId]),
    source = sourceOf(rule),
    side = rule.verdict !== "does-not-apply" ? dutySide(rule.ruleId) : undefined;
  return (
    <div className="evidence" data-v={rule.verdict}>
      <h3>{ruleTitle(rule.ruleId)}</h3>
      <p className="evidence-v">
        <Says verdict={rule.verdict} />
        {rule.appliesFrom && rule.verdict !== "does-not-apply" && (
          <span>from {long(rule.appliesFrom)}</span>
        )}
        {side && <span>{side[0]!.toUpperCase() + side.slice(1)} duty</span>}
      </p>
      {rule.verdict === "cannot-tell" && /\bAs its \w+\b/.test(rule.reason) && (
        <p className="hint">Read any duty below as: if the rule covers you.</p>
      )}
      <div className="reason">
        <Glossed text={rule.reason} />
      </div>
      <div className="sides">
        <section>
          <h4>{basis.some((b) => b.quote) ? "What the page says" : "What you told us"}</h4>
          {basis.length === 0 && <p>No single answer decides this rule.</p>}
          {basis.map((b) => (
            <div className="told" key={b.factId}>
              {b.quote && <blockquote>“{b.quote}”</blockquote>}
              <p>{b.question}</p>
              <p>
                <b>{b.answer}</b>
              </p>
              <Btn
                small
                kind="quiet"
                aria-label={`Change answer: ${b.question}`}
                onClick={() => onChange(b.factId)}
              >
                Change answer
              </Btn>
            </div>
          ))}
        </section>
        <section>
          <h4>What the rule says</h4>
          {source ? (
            <>
              <p className="law">
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.label}
                </a>{" "}
                <span>{source.binding ? "Binding source" : "Guidance"}</span>
              </p>
              {source.excerpt ? <p>{source.excerpt}</p> : <p>Read the wording at the source.</p>}
              <Cites ids={rule.citations.filter((c) => c !== source.id)} />
            </>
          ) : (
            <p>No provision is cited for this rule.</p>
          )}
        </section>
      </div>
    </div>
  );
}
function Rules({
  flow,
  result,
  rules,
  picked,
  onPick,
  onChange,
  onHover,
}: {
  onHover: (i: number | undefined) => void;
  flow: Flow;
  result: FullAssessmentResult;
  rules: readonly FullObligation[];
  picked: string | undefined;
  onPick: (id: string) => void;
  onChange: (id: string) => void;
}) {
  const wide = useWide("(min-width: 1000px)"),
    sorted = sortRules(rules),
    [showNo, setShowNo] = useState(sorted[0]?.verdict === "does-not-apply"),
    selected = rules.find((o) => o.ruleId === picked),
    open = openQuestions(flow.answers),
    shared = sharedOpening(rules.filter((o) => o.verdict === "cannot-tell"));
  useEffect(() => {
    if (selected?.verdict === "does-not-apply") setShowNo(true);
  }, [picked]);
  const row = (o: FullObligation, short = false) => {
    const on = o.ruleId === picked;
    return (
      <li
        key={o.ruleId}
        data-on={on || undefined}
        onPointerEnter={() => onHover(rules.indexOf(o))}
        onPointerLeave={() => onHover(undefined)}
      >
        <button
          type="button"
          aria-pressed={wide ? on : undefined}
          aria-expanded={wide ? undefined : on}
          onClick={() => onPick(on && !wide ? "" : o.ruleId)}
        >
          <Mark verdict={o.verdict} />
          <span>
            {short ? shortTitle(o.ruleId) : ruleTitle(o.ruleId)}
            <small>{sourceOf(o)?.label}</small>
          </span>
        </button>
        {!wide && on && <Evidence flow={flow} rule={o} onChange={onChange} />}
      </li>
    );
  };
  return (
    <div className="rules">
      <div className="rules-list">
        {(["applies", "cannot-tell", "does-not-apply"] as const).map((v) => {
          const list = sorted.filter((o) => o.verdict === v);
          if (!list.length) return null;
          const shut = v === "does-not-apply" && !showNo;
          return (
            <section key={v} className={`group group-${v}`} aria-labelledby={`rules-${v}`}>
              <h2 id={`rules-${v}`}>
                {v === "does-not-apply" ? (
                  <button
                    type="button"
                    className="group-fold"
                    aria-expanded={!shut}
                    onClick={() => setShowNo(shut)}
                  >
                    <Says verdict={v} />
                    <b>{list.length}</b>
                    <Icon name="down" />
                  </button>
                ) : (
                  <>
                    <b>{list.length}</b> <Says verdict={v} />
                  </>
                )}
              </h2>
              {v === "cannot-tell" && shared && (
                <p className="hint">
                  {shared.count} of these wait on the same point: {shared.sentence}
                </p>
              )}
              {v === "cannot-tell" && open.length > 0 && (
                <details className="settle">
                  <summary>Questions that could settle some of these</summary>
                  {open.map((q) => (
                    <div key={q.factId}>
                      <p>{factById(q.factId)?.question}</p>
                      {flow.order.includes(q.factId) && (
                        <Btn
                          small
                          aria-label={`Answer: ${factById(q.factId)?.question}`}
                          onClick={() => onChange(q.factId)}
                        >
                          Answer it
                        </Btn>
                      )}
                    </div>
                  ))}
                  <p className="hint">
                    The others need a lawyer or more facts; see each rule’s reason.
                  </p>
                </details>
              )}
              {!shut &&
                (list.length > 8 ? (
                  <div className="families">
                    {FAMILIES.map(([name, at]) => {
                      const some = at.map((i) => rules[i]!).filter((o) => o?.verdict === v);
                      return (
                        some.length > 0 && (
                          <details key={name} open={some.some((o) => o.ruleId === picked)}>
                            <summary>
                              <span>{name}</span>
                              <small>{some.length}</small>
                            </summary>
                            <ul>{some.map((o) => row(o, true))}</ul>
                          </details>
                        )
                      );
                    })}
                  </div>
                ) : (
                  <ul>{list.map((o) => row(o))}</ul>
                ))}
            </section>
          );
        })}
      </div>
      {wide && (
        <div
          className="rules-why"
          role="region"
          aria-label="Why, for the chosen rule"
          aria-live="polite"
        >
          {selected ? (
            <Evidence key={selected.ruleId} flow={flow} rule={selected} onChange={onChange} />
          ) : (
            result.obligations
              .filter((o) => o.ruleId === picked)
              .map((o) => <Evidence key={o.ruleId} flow={flow} rule={o} onChange={onChange} />)
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- to do ---------- */
export function Template({ t }: { t: TemplateBlock }) {
  return (
    <details className="template">
      <summary>{t.title}</summary>
      <p>{t.use}</p>
      <pre tabIndex={0} aria-label={`Text of ${t.title}`}>
        {t.text}
      </pre>
      <div className="acts">
        <CopyText text={t.text} />
      </div>
      <Cites ids={t.sources} />
    </details>
  );
}
export function Guide({ g }: { g: GuideBlock }) {
  const lines = (l: readonly { text: string; source: string }[]) =>
    l.map((x) => (
      <li key={x.text}>
        {x.text} <Out id={x.source} />
      </li>
    ));
  return (
    <div className="guide">
      <p className="hint">
        {g.owner}. {g.sizeLabel}
      </p>
      <ol>{lines(g.steps)}</ol>
      {g.prepare.length > 0 && (
        <>
          <h4>What to prepare</h4>
          <ul>{lines(g.prepare)}</ul>
        </>
      )}
      {g.askVendor.length > 0 ? (
        <>
          <h4>What to ask your vendor</h4>
          <ul>{lines(g.askVendor)}</ul>
        </>
      ) : (
        g.noVendorAsk && <p className="hint">{g.noVendorAsk}</p>
      )}
    </div>
  );
}
/** Long steps list several actions after one another; the first is the title and the rest are shown as a list. */
export const splitTask = (title: string) => {
  const [first, ...rest] = title.replace(/\.$/, "").split("; ");
  return { first: `${first}.`, rest: rest.map((r) => r[0]!.toUpperCase() + r.slice(1)) };
};
export function TaskBody({ t }: { t: Task }) {
  const { rest } = splitTask(t.title);
  return (
    <>
      {rest.length > 0 && (
        <ul className="also">
          {rest.map((r) => (
            <li key={r}>{r}.</li>
          ))}
        </ul>
      )}
      <dl className="task-facts">
        <div>
          <dt>Who</dt>
          <dd>{t.who}</dd>
        </div>
        {t.effort && (
          <div>
            <dt>Effort</dt>
            <dd>{t.effort}</dd>
          </div>
        )}
        <div>
          <dt>Because of</dt>
          <dd>{t.because}</dd>
        </div>
      </dl>
      {t.guide && (
        <details>
          <summary>How to do this</summary>
          <Guide g={t.guide} />
        </details>
      )}
      {t.templates.map((x) => (
        <Template key={x.id} t={x} />
      ))}
    </>
  );
}
export function GetHelp({
  flow,
  titles,
  title,
}: {
  flow: Flow;
  titles: readonly string[];
  title: string;
}) {
  const [open, setOpen] = useState(false),
    [choice, setChoice] = useState(title),
    [note, setNote] = useState(""),
    [file, setFile] = useState<File>(),
    [sent, setSent] = useState<{ id: string; file?: string | undefined }>(),
    [fault, setFault] = useState(""),
    { busy, problem, run } = useCall(),
    status = useAccountStatus(),
    who = status?.email ?? undefined;
  async function send(e: FormEvent) {
    e.preventDefault();
    setFault("");
    if (choice === HELP_OTHER && !note.trim()) {
      setFault("Say what you need.");
      return;
    }
    const refused = file
      ? !/\.(pdf|docx)$/i.test(file.name)
        ? HELP_COPY.fileRefused
        : file.size > HELP_FILE_MB * 1_000_000
          ? HELP_COPY.fileTooLarge
          : ""
      : "";
    const reply = await run(async () => {
      const r = await sendHelp(flow, choice, note.trim(), file && !refused ? file : undefined);
      if (!r.ok)
        return {
          ok: false as const,
          problem: r.status === 409 ? HELP_COPY.tooMany : HELP_COPY.failed,
        };
      return { ok: true as const, value: r };
    });
    if (reply?.ok)
      setSent({
        id: reply.value.id,
        file: refused || (reply.value.fileReason ? fileProblem(reply.value.fileReason) : undefined),
      });
  }
  return (
    <>
      <Btn
        small
        onClick={() => {
          setOpen(true);
          setSent(undefined);
          setChoice(title);
        }}
      >
        {HELP_COPY.button}
        <span className="sr"> with: {splitTask(title).first}</span>
      </Btn>
      <Dialog open={open} title={HELP_COPY.title} onClose={() => setOpen(false)}>
        {!who ? (
          <>
            <p>{HELP_COPY.signedOut}</p>
            <div className="acts">
              <Btn kind="main" onClick={() => setOpen(false)}>
                Close
              </Btn>
            </div>
          </>
        ) : sent ? (
          <div role="status">
            <p>
              <b>{HELP_COPY.sent}</b>
            </p>
            <Fault>{sent.file}</Fault>
            <div className="acts">
              <a
                className="btn btn-main"
                href={`/account/help/${sent.id}`}
                onClick={() => setOpen(false)}
              >
                Open your request
              </a>
              <Btn onClick={() => setOpen(false)}>Close</Btn>
            </div>
          </div>
        ) : (
          <form className="stack" onSubmit={send}>
            <Field
              as="select"
              label={HELP_COPY.choose}
              value={choice}
              onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
                setChoice(e.currentTarget.value)
              }
            >
              {[...new Set(titles), HELP_OTHER].map((t) => (
                <option key={t} value={t}>
                  {t === HELP_OTHER ? t : splitTask(t).first}
                </option>
              ))}
            </Field>
            <Field
              as="textarea"
              rows={4}
              maxLength={2000}
              label={choice === HELP_OTHER ? HELP_COPY.noteRequired : HELP_COPY.note}
              value={note}
              onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
                setNote(e.currentTarget.value)
              }
              fault={fault}
            />
            <Field
              type="file"
              label={HELP_COPY.file}
              hint={HELP_COPY.fileHint}
              accept=".pdf,.docx"
              onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
                setFile(e.currentTarget.files?.[0])
              }
            />
            <p className="hint">{HELP_COPY.terms}</p>
            <Fault>{problem}</Fault>
            <div className="acts">
              <Btn kind="main" type="submit" busy={busy}>
                {busy ? HELP_COPY.sending : HELP_COPY.send}
              </Btn>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
export function Todos({
  flow,
  tasks,
  open,
}: {
  flow: Flow;
  tasks: readonly Task[];
  open: boolean;
}) {
  if (!tasks.length)
    return (
      <p className="lead">
        {open
          ? "No steps yet: answer the points under “Can’t tell yet” first."
          : "Nothing to do on these answers."}
      </p>
    );
  const titles = tasks.map((t) => t.title);
  return (
    <div className="todos">
      {LANES.map((lane) => {
        const list = tasks.filter((t) => t.lane === lane);
        return list.length ? (
          <section key={lane} aria-labelledby={`lane-${lane}`}>
            <h2 id={`lane-${lane}`}>{lane}</h2>
            <ol>
              {list.map((t) => (
                <li key={t.title}>
                  <div className="due">
                    {t.due && t.due !== lane ? <p>{t.due}</p> : <p>{lane}</p>}
                  </div>
                  <div className="todo-b">
                    <h3>{splitTask(t.title).first}</h3>
                    <TaskBody t={t} />
                    <GetHelp flow={flow} titles={titles} title={t.title} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : null;
      })}
    </div>
  );
}

/* ---------- vendor ---------- */
export function Vendor({
  flow,
  result,
  answers,
  onAnswer,
  stored,
}: {
  flow: Flow;
  result: FullAssessmentResult;
  answers: ChecklistAnswerMap;
  onAnswer: (id: string, v: ChecklistAnswer | undefined) => void;
  stored: boolean;
}) {
  const { lists } = useMemo(() => checklistOf(flow, result, answers), [flow, result, answers]);
  // Open at first: the first duty, and any duty already begun. Fixed on arrival, so nothing folds up while someone answers.
  const [first] = useState(
    () =>
      new Set(
        lists.filter((l, i) => i === 0 || l.items.some((q) => answers[q.id])).map((l) => l.ruleId),
      ),
  );
  if (!lists.length) return <p className="lead">No vendor questions come up on these answers.</p>;
  return (
    <div className="vendor">
      <p>{ANSWER_NOTE}</p>
      <p className="vendor-key">
        {CHECKLIST_ANSWERS.map((a) => (
          <span key={a}>
            <b>{ANSWER_LABEL[a]}</b> {ANSWER_MEANING[a]}
          </span>
        ))}
      </p>
      <p role="status" className="hint">
        {!stored &&
          "Your latest answer could not be saved in this browser. It stays until you reload this page, then it is lost."}
      </p>
      {[...new Set(lists.map((l) => l.intro))].map((intro) => {
        const of = lists.filter((l) => l.intro === intro);
        return (
          <section key={intro}>
            <p className="vendor-intro">{intro}</p>
            {of.map((l) => {
              const rule = result.obligations.find((o) => o.ruleId === l.ruleId),
                n = l.items.filter((q) => answers[q.id]).length;
              return (
                <details key={l.ruleId} className="duty" open={first.has(l.ruleId)}>
                  <summary>
                    {rule && <Mark verdict={rule.verdict} />}
                    <h2>{l.title}</h2>
                    <span>
                      {n} of {l.items.length} answered
                    </span>
                  </summary>
                  <ol>
                    {l.items.map((q) => (
                      <li key={q.id}>
                        <fieldset>
                          <legend>
                            {q.text} <Out id={q.source} />
                          </legend>
                          <div className="seg">
                            {CHECKLIST_ANSWERS.map((a) => (
                              <label key={a}>
                                <input
                                  type="radio"
                                  name={q.id}
                                  checked={answers[q.id] === a}
                                  onChange={() => onAnswer(q.id, a)}
                                />
                                <span>{ANSWER_LABEL[a]}</span>
                              </label>
                            ))}
                            <Btn
                              small
                              kind="quiet"
                              disabled={!answers[q.id]}
                              aria-label={`Clear answer: ${q.text}`}
                              onClick={() => onAnswer(q.id, undefined)}
                            >
                              Clear
                            </Btn>
                          </div>
                        </fieldset>
                      </li>
                    ))}
                  </ol>
                </details>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- full report ---------- */
const VERDICTS: Record<string, Verdict> = {
  Applies: "applies",
  "Does not apply": "does-not-apply",
  "Doesn’t apply": "does-not-apply",
  "Can’t tell yet": "cannot-tell",
};
export function ReportBlock({ block }: { block: Block }) {
  if (block.type === "text") return <p>{block.text}</p>;
  if (block.type === "copy")
    return (
      <div className="letter">
        <pre tabIndex={0} aria-label="Text to send">
          {block.text}
        </pre>
        <div className="acts">
          <CopyText text={block.text} />
          <a
            className="btn btn-line btn-small"
            href={`mailto:?subject=${encodeURIComponent("Questions about your tool and the EU AI Act")}&body=${encodeURIComponent(block.text)}`}
          >
            Send by email
          </a>
        </div>
      </div>
    );
  if (block.type === "guide")
    return (
      <details className="r-item">
        <summary>{block.title}</summary>
        <Guide g={block} />
      </details>
    );
  if (block.type === "template") return <Template t={block} />;
  if (block.type === "checklist") return <VendorPlain b={block} />;
  const m = /^(Applies|Does not apply|Doesn’t apply|Can’t tell yet): (.*)$/.exec(block.heading),
    date = /^\d{4}-\d{2}-\d{2}$/.test(block.heading);
  return (
    <div className="r-item">
      <h3>
        {m ? (
          <>
            <Says verdict={VERDICTS[m[1]!]!} /> {m[2]}
          </>
        ) : date ? (
          long(block.heading)
        ) : (
          block.heading
        )}
      </h3>
      {block.lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {block.sources && <Cites ids={block.sources} />}
    </div>
  );
}
const VendorPlain = ({ b }: { b: ChecklistBlock }) => (
  <div className="r-item">
    <h3>{b.title}</h3>
    <ul>
      {b.items.map((i) => (
        <li key={i.id}>
          {i.text} <b>{i.answer ? `Your answer: ${ANSWER_LABEL[i.answer]}` : "Not answered"}</b>
        </li>
      ))}
    </ul>
  </div>
);
export function FullReport({ sections }: { sections: readonly ReportSection[] }) {
  const [at, setAt] = useState(0),
    s = sections[at]!,
    top = useRef<HTMLHeadingElement>(null);
  const open = (i: number) => {
    setAt(i);
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    });
  };
  const out =
    s.id === "verdicts"
      ? s.blocks.filter((b) => b.type === "item" && b.heading.startsWith("Does not apply:"))
      : [];
  return (
    <section className="full" aria-label="Full report">
      <nav aria-label="Report sections">
        <ol>
          {sections.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                aria-current={i === at ? "true" : undefined}
                onClick={() => open(i)}
              >
                {x.title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="full-pick">
        <Field
          as="select"
          label="Report section"
          value={String(at)}
          onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
            open(Number(e.currentTarget.value))
          }
        >
          {sections.map((x, i) => (
            <option key={x.id} value={String(i)}>
              {i + 1}. {x.title}
            </option>
          ))}
        </Field>
      </div>
      <article>
        <p className="hint">
          {at + 1} of {sections.length}
        </p>
        <h2 ref={top} tabIndex={-1}>
          {s.title}
        </h2>
        {s.blocks
          .filter((b) => !out.includes(b))
          .map((b, i) => (
            <ReportBlock key={`${s.id}${i}`} block={b} />
          ))}
        {out.length > 0 && (
          <details>
            <summary>{many(out.length, "rule")} that don’t apply</summary>
            {out.map((b, i) => (
              <ReportBlock key={i} block={b} />
            ))}
          </details>
        )}
        <div className="acts full-turn">
          {at > 0 && (
            <Btn back onClick={() => open(at - 1)}>
              Back: {sections[at - 1]!.title}
            </Btn>
          )}
          {at < sections.length - 1 && (
            <Btn onClick={() => open(at + 1)}>Next: {sections[at + 1]!.title}</Btn>
          )}
        </div>
      </article>
    </section>
  );
}

/* ---------- a person ---------- */
const WHO: Record<string, string> = { "compliance-expert": "an AI Act expert", lawyer: "a lawyer" };
const SEEN = "your answers, company and tool name, page address and quoted words";
type Sent = "idle" | "sending" | "sent" | "failed";
/** What a card turns into once it has done its job. The other card keeps its own. */
const Reply = ({
  id,
  title,
  heading,
  children,
}: {
  id: string;
  title: string;
  heading: Ref<HTMLHeadingElement>;
  children: ReactNode;
}) => (
  <section className="person-done" aria-labelledby={id}>
    <i aria-hidden="true">
      <Icon name="check" />
    </i>
    <h3 id={id} ref={heading} tabIndex={-1}>
      {title}
    </h3>
    <p>{children}</p>
  </section>
);
export function Person({
  result,
  sent,
  asked,
  onSend,
  onAsk,
}: {
  result: FullAssessmentResult;
  sent: Sent;
  asked: string | undefined;
  onSend: () => void;
  onAsk: (email: string) => Promise<boolean>;
}) {
  const { level, fired } = result.review,
    needed = level !== "automatic",
    talk = needed ? `Talk to ${WHO[level]}` : "Talk to a lawyer",
    done = useRef<HTMLHeadingElement>(null),
    left = useRef<HTMLHeadingElement>(null),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(""),
    form = useRef<HTMLFormElement>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const email = String(new FormData(form.current!).get("email")).trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setFailed("Enter an email address, such as you@company.example.");
      form.current!.querySelector("input")!.focus();
      return;
    }
    setBusy(true);
    setFailed("");
    const ok = await onAsk(email);
    setBusy(false);
    if (ok) {
      toast("Your request is sent.");
      requestAnimationFrame(() => done.current?.focus());
    } else
      setFailed("This could not be sent. Check the address and try again, or download the report.");
  }
  const was = useRef(sent);
  useEffect(() => {
    if (was.current === "sending" && sent === "sent") left.current?.focus();
    was.current = sent;
  }, [sent]);
  return (
    <div className="person">
      <h2 id="person-title" tabIndex={-1}>
        {needed ? `Have ${WHO[level]} look at it.` : "Want a lawyer to look at it too?"}
      </h2>
      {!needed && <p className="lead">It’s optional. Nothing in this result calls for it.</p>}
      {needed && (
        <section className="why-person" aria-labelledby="why-person">
          <h3 id="why-person">Why we recommend it</h3>
          <ul>
            {fired.map((r) => (
              <li key={r.ruleId}>{r.reason}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="person-ways">
        {needed &&
          (sent === "sent" ? (
            <Reply id="way-1" title="Sent to be checked." heading={left}>
              An expert reads your case. We see later changes to your answers too.
            </Reply>
          ) : (
            <section aria-labelledby="way-1">
              <Icon name="inbox" />
              <h3 id="way-1">Have it checked</h3>
              <p role="status">
                {
                  {
                    idle: "An expert reads your case. Nobody contacts you.",
                    sending: "Sending this to an expert…",
                    failed:
                      "This could not be sent to an expert. Try again, or download the report.",
                  }[sent]
                }
              </p>
              <Btn kind="main" busy={sent === "sending"} onClick={onSend}>
                Send it to be checked
              </Btn>
            </section>
          ))}
        {asked ? (
          <Reply id="way-2" title="We have your request." heading={done}>
            We write to <b>{asked}</b> with the price first. Nothing is charged until you agree.
          </Reply>
        ) : (
          <form ref={form} onSubmit={submit} noValidate aria-labelledby="way-2">
            <Icon name="chat" />
            <h3 id="way-2">{talk}</h3>
            <p>Paid. You get the price first.</p>
            <Field
              label="Your email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={200}
              required
              fault={failed}
            />
            <Btn kind={needed ? "line" : "main"} type="submit" busy={busy}>
              {talk}
            </Btn>
          </form>
        )}
      </div>
      <p className="hint">
        They see {SEEN}, and later changes to your answers. It is stored.{" "}
        <a href="/privacy">Privacy policy</a>
      </p>
    </div>
  );
}

/* ---------- keep it ---------- */
/** One line under the result: what it is, and the one thing to do about it. */
const Slip = ({
  icon,
  title,
  text,
  children,
}: {
  icon: IconName;
  title: string;
  text: ReactNode;
  children: ReactNode;
}) => (
  <div className="slip">
    <Icon name={icon} />
    <p>
      <b>{title}</b>
      <small>{text}</small>
    </p>
    {children}
  </div>
);
const DECLINED = "aag-no-account",
  HELD = "aag-saved";
const declinedBefore = () => {
  try {
    return sessionStorage.getItem(DECLINED) === checkId();
  } catch {
    return false;
  }
};
const heldBefore = (flow: Flow) => {
  try {
    return sessionStorage.getItem(HELD) === JSON.stringify(flow.answers);
  } catch {
    return false;
  }
};
function useKeep(flow: Flow, getPdf: () => void) {
  const status = useAccountStatus(),
    signedIn = status?.open === true && status.email != null,
    [panel, setPanel] = useState<"" | "save" | "pdf">(""),
    [mail, setMail] = useState(""),
    [fault, setFault] = useState(""),
    [declined, setDeclined] = useState(false),
    [kept, setKept] = useState(false),
    [outcome, setOutcome] = useState<SaveOutcome>(),
    [busy, setBusy] = useState(false),
    [pending, setPending] = useState(false);
  // A changed answer is a different report: what was said about the last one no longer holds.
  useEffect(() => {
    setOutcome(undefined);
    setDeclined(declinedBefore());
    setKept(heldBefore(flow));
  }, [flow]);
  const decline = () => {
    setDeclined(true);
    try {
      sessionStorage.setItem(DECLINED, checkId());
    } catch {
      /* the offer comes back on a reload */
    }
  };
  async function file(email?: string) {
    setBusy(true);
    const r = await saveReport(flow, email);
    setBusy(false);
    setOutcome(r);
    if (r.kind === "saved") {
      setKept(true);
      toast("Saved to your account.", { label: "See your reports", href: "/account" });
    }
    return r;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    const email = mail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setFault("Enter an email address, such as you@company.example.");
      return;
    }
    setFault("");
    const pdf = panel === "pdf";
    await file(email);
    setPanel("");
    if (pdf) getPdf();
  }
  const form = (
    <form className="stack" onSubmit={submit} noValidate>
      <Field
        label={
          panel === "pdf"
            ? "Your email, so we can keep this report for you"
            : "Your email, to open your reports later"
        }
        type="email"
        autoComplete="email"
        maxLength={200}
        placeholder="you@company.eu"
        value={mail}
        onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
          setMail(e.currentTarget.value)
        }
        fault={fault}
      />
      <div className="acts">
        <Btn kind="main" type="submit" busy={busy}>
          {panel === "pdf" ? "Save and download" : "Save to my account"}
        </Btn>
        <Btn
          onClick={() => {
            if (panel === "pdf") {
              decline();
              getPdf();
            }
            setPanel("");
          }}
        >
          {panel === "pdf" ? "Just download" : "Cancel"}
        </Btn>
      </div>
      <p className="hint">
        One sign-in link, and delete it all whenever you like. <a href="/privacy">Privacy policy</a>
      </p>
    </form>
  );
  const asksFirst =
    status?.open === true && !signedIn && !kept && !declined && outcome?.kind !== "emailed";
  const node = (
    <div className="keep" aria-live="polite">
      {outcome?.kind === "emailed" ? (
        <Slip
          icon="check"
          title="Check your email"
          text={`We sent a sign-in link to ${outcome.email}. It keeps this report for you.`}
        >
          <span />
        </Slip>
      ) : kept || !status?.open ? null : panel === "save" ? (
        form
      ) : (
        !declined && (
          <>
            <Slip
              icon="report"
              title="Keep this report"
              text={status.email ?? "Find it again whenever you like"}
            >
              <Btn small busy={busy} onClick={() => (signedIn ? void file() : setPanel("save"))}>
                Save<span className="sr">{signedIn ? " this report" : " to my account"}</span>
              </Btn>
              <IconBtn
                icon="close"
                tip="Not now"
                about=", do not keep this report"
                onClick={decline}
              />
            </Slip>
            {outcome?.kind === "failed" && <Fault>{outcome.text}</Fault>}
          </>
        )
      )}
      <Dialog open={panel === "pdf"} title="Download your report" onClose={() => setPanel("")}>
        {form}
      </Dialog>
    </div>
  );
  // A PDF asked for before the account status has arrived waits for it: whether to ask for an
  // address first depends on it.
  useEffect(() => {
    if (!pending || status === undefined) return;
    setPending(false);
    if (asksFirst) setPanel("pdf");
    else getPdf();
  }, [pending, status, asksFirst, getPdf]);
  return {
    node,
    pdf: () => {
      if (status === undefined) setPending(true);
      else if (asksFirst) setPanel("pdf");
      else getPdf();
    },
  };
}

/** Every answer given, so any one can be changed, including those no single rule rests on. */
function AllAnswers({ flow, onChange }: { flow: Flow; onChange: (id: string) => void }) {
  const given = Object.entries(flow.answers).flatMap(([id, value]) => {
    const fact = factById(id);
    return fact
      ? [
          {
            id,
            question: fact.question,
            answer: fact.options.find((o) => o.value === value)?.label ?? value,
          },
        ]
      : [];
  });
  if (given.length === 0) return null;
  return (
    <details className="all-answers">
      <summary>All your answers ({given.length})</summary>
      <ul>
        {given.map((a) => (
          <li key={a.id}>
            <p>{a.question}</p>
            <p>
              <b>{a.answer}</b>
            </p>
            <Btn
              small
              kind="quiet"
              aria-label={`Change answer: ${a.question}`}
              onClick={() => onChange(a.id)}
            >
              Change answer
            </Btn>
          </li>
        ))}
      </ul>
    </details>
  );
}

/* ---------- the page ---------- */
type View = "rules" | "todo" | "vendor" | "report" | "person";
export function Result({
  flow,
  result,
  check,
  onChange,
  onBack,
  onAsked,
}: {
  flow: Flow;
  result: FullAssessmentResult;
  check: string;
  onChange: (id: string) => void;
  onBack: () => void;
  onAsked: () => void;
}) {
  const rules = useMemo(() => countedRules(result), [result]),
    marks = marksOf(rules),
    title = useRef<HTMLHeadingElement>(null),
    body = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<View>("rules"),
    [picked, setPicked] = useState<string | undefined>(() => openingRule(result)),
    [hover, setHover] = useState<number>(),
    [answers, onAnswer, stored] = useChecklist(check),
    [asked, setAsked] = useState<string>(),
    [sent, setSent] = useState<Sent>(wasSent(check) ? "sent" : "idle"),
    [making, setMaking] = useState<"" | "making" | "failed">("");
  const tasks = useMemo(() => tasksOf(flow, result), [flow, result]),
    sections = useMemo(
      () => readable(reportSections(flow, result, today(), answers)),
      [flow, result, answers],
    ),
    dates = useMemo(
      () => calendarFile(reportSections(flow, result, today(), {}), flow.tool, new Date()),
      [flow, result],
    );
  const notAi = flow.answers.usesAi === "no",
    scope = result.obligations.find((o) => o.ruleId === "2-scope")!.verdict,
    needed = result.review.level !== "automatic";
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, []);
  /** Adds the result to the log the experts read, and keeps a sent case up to date. */
  useEffect(() => {
    const abort = new AbortController();
    logResult(flow, abort.signal);
    void refreshSentCase(flow, abort.signal);
    return () => abort.abort();
  }, [flow]);
  const send = async (email?: string) => {
    if (!email) setSent("sending");
    const ok = await sendCase(flow, email);
    if (ok) setSent("sent");
    else if (!email) setSent("failed");
    if (ok && email) setAsked(email);
    return ok;
  };
  const getPdf = () => {
    setMaking("making");
    savePdf(flow, result, answers).then(
      () => setMaking(""),
      () => setMaking("failed"),
    );
  };
  const keep = useKeep(flow, getPdf);
  const show = (t: View) => {
    setTab(t);
    requestAnimationFrame(() => {
      const y = body.current!.getBoundingClientRect().top;
      if (y < 0) body.current!.scrollIntoView();
    });
  };
  /** From the note under the result: opens the tab and goes to it, where the reason is the first thing to read. */
  const showWhy = () => {
    setTab("person");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.getElementById("person-title")?.focus({ preventScroll: true });
        const tab = document.getElementById("tab-person");
        if (tab) tab.parentElement!.scrollLeft = tab.offsetLeft;
        body.current!.scrollIntoView({
          block: "start",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
      }),
    );
  };
  const blocking = ["usesAi", "euLink"].filter((id) => flow.answers[id] === "unknown"),
    would = useMemo(
      () =>
        blocking.length
          ? evaluateFullRules({
              ...flow.answers,
              ...Object.fromEntries(blocking.map((b) => [b, "yes"])),
            }).filter((o) => o.ruleId !== "2-scope" && o.verdict === "applies")
          : [],
      [flow],
    );
  const lane = hover === undefined ? undefined : rules[hover]; // the rule under the pointer, in the list or on the ring
  const tabs: [View, ReactNode][] = [
    ...(notAi
      ? []
      : ([
          ["rules", "Rules"],
          ["todo", `To do (${tasks.length})`],
          ["vendor", "Vendor checklist"],
        ] as [View, string][])),
    ["report", "Full report"],
    ["person", result.review.level === "compliance-expert" ? "Ask an expert" : "Ask a lawyer"],
  ];
  const now = notAi && !["report", "person"].includes(tab) ? "report" : tab;
  return (
    <div className="result">
      <section className="answer stage" aria-labelledby="answer">
        <Glow />
        <Dial
          fresh
          className="answer-dial"
          marks={marks}
          on={hover}
          onHover={setHover}
          onPick={(i) => {
            setPicked(rules[i]!.ruleId);
            show(notAi ? "report" : "rules");
          }}
        >
          {lane ? (
            <>
              <span className="dial-name">{ruleTitle(lane.ruleId)}</span>
              <span>{WORD[lane.verdict]}</span>
            </>
          ) : (
            <>
              <b>{count(rules, "applies")}</b>
              <span>
                of {rules.length} {count(rules, "applies") === 1 ? "applies" : "apply"}
              </span>
            </>
          )}
        </Dial>
        <div className="answer-say">
          <p className="answer-for">
            {flow.tool}
            {flow.company && (
              <>
                {" "}
                at <em>{flow.company}</em>
              </>
            )}
          </p>
          <h1 id="answer" ref={title} tabIndex={-1}>
            {notAi ? `The AI Act does not cover ${flow.tool}.` : headline(rules, flow.tool)}
          </h1>
          <dl className="answer-tally">
            {(["applies", "cannot-tell", "does-not-apply"] as const).map((v) => (
              <div key={v}>
                <dt>
                  <Says verdict={v} />
                </dt>
                <dd>{count(rules, v)}</dd>
              </div>
            ))}
          </dl>
          {!notAi && scope !== "applies" && (
            <p>
              <b>{SCOPE_WORDS[scope]}</b>
            </p>
          )}
          <div className="acts">
            <Btn kind="main" icon="download" busy={making === "making"} onClick={keep.pdf}>
              {making === "making" ? "Making your PDF" : "Download PDF"}
            </Btn>
            {dates && (
              <Btn icon="calendar" onClick={() => saveCalendar(dates, flow.tool)}>
                Add dates to calendar
              </Btn>
            )}
          </div>
          <p className="sr" role="status">
            {making === "making" ? "Making the PDF" : ""}
          </p>
          {making === "failed" && <Fault>The PDF could not be made. Try again.</Fault>}
          <p className="hint">Indicative assessment, not legal advice. AI-generated.</p>
        </div>
      </section>
      <div className="result-next">
        {keep.node}
        {needed && now !== "person" && (
          <Slip
            icon={sent === "sent" ? "check" : "scale"}
            title={
              sent === "sent"
                ? "Your case is with an expert"
                : `We recommend ${WHO[result.review.level]}`
            }
            text={
              sent === "sent"
                ? "Nobody contacts you unless you ask"
                : "Nothing is sent unless you send it"
            }
          >
            <Btn small kind={sent === "sent" ? "line" : "main"} onClick={showWhy}>
              {sent === "sent" ? "See the details" : "See why"}
            </Btn>
          </Slip>
        )}
      </div>
      {notAi && (
        <aside className="blocked">
          <p>
            You said it only follows fixed rules a person wrote. If it learns from data or writes
            its own replies, change that answer.
          </p>
          <Btn onClick={() => onChange("usesAi")}>Change answer</Btn>
        </aside>
      )}
      {blocking[0] && (
        <aside className="blocked" aria-label="One open question">
          <div>
            <p>One answer is holding everything back</p>
            <h2>{factById(blocking[0])?.question}</h2>
            {would.length > 0 && (
              <p>
                If the answer is yes, these would apply:{" "}
                {would.map((o) => ruleTitle(o.ruleId)).join(", ")}.
              </p>
            )}
          </div>
          <Btn kind="main" onClick={() => onChange(blocking[0]!)}>
            Answer it
          </Btn>
        </aside>
      )}
      <div className="result-body" ref={body}>
        <Tabs label="Your result" tabs={tabs} value={now} onChange={show} />
        <div role="tabpanel" id={`panel-${now}`} aria-labelledby={`tab-${now}`} tabIndex={-1}>
          {now === "rules" && (
            <Rules
              flow={flow}
              result={result}
              rules={rules}
              picked={picked}
              onPick={setPicked}
              onChange={onChange}
              onHover={setHover}
            />
          )}
          {now === "todo" && (
            <Todos flow={flow} tasks={tasks} open={count(rules, "cannot-tell") > 0} />
          )}
          {now === "vendor" && (
            <Vendor
              flow={flow}
              result={result}
              answers={answers}
              stored={stored}
              onAnswer={onAnswer}
            />
          )}
          {now === "report" && <FullReport sections={sections} />}
          {now === "person" && (
            <Person
              result={result}
              sent={sent}
              asked={asked}
              onSend={() => void send()}
              onAsk={async (email) => {
                const ok = await send(email);
                if (ok) onAsked();
                return ok;
              }}
            />
          )}
        </div>
        <AllAnswers flow={flow} onChange={onChange} />
        <p className="result-back">
          <Btn back onClick={onBack}>
            Back to your answers
          </Btn>
        </p>
      </div>
    </div>
  );
}
