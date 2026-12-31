"use client";
// The check: one address, one thing at a time. The rules engine decides what is asked and what the answer is.
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  PAGE_FACTS,
  evaluateFullRules,
  type Answers,
  type Fact,
  type Hint,
  type LegalTestStep,
} from "@aag/engine";
import { Glow } from "../brightline/glow";
import { Icon } from "../brightline/icons";
import { COUNT, Dial, Ring } from "../brightline/ring";
import { useWho, whoLinks } from "../brightline/who";
import { Btn, Dialog, Fault, Field, Mark, Tick, Wordmark, useSlide } from "../brightline/ui";
import { WORD, many, marksOf, type Verdict } from "../brightline/words";
import { FAMILIES, shortTitle } from "../brightline/families";
import { checkId, keepsCopy, newCheck, setKeepCopy } from "../lib/check-id";
import { adds, answerText } from "../lib/copy";
import { entryProblems } from "../lib/entry";
import {
  EMPTY_FLOW,
  STEP_NAMES,
  answer,
  answerScreen,
  edit,
  factById,
  finishReading,
  goBack,
  hintFor,
  restore,
  roleName,
  ruleTitle,
  screens,
  stepStates,
  view,
  type Flow,
} from "../lib/flow";
import { profile } from "../lib/profile";
import { readReply, stepRows } from "../lib/read-stream";
import {
  GROUPS,
  SCREENING,
  SCREENING_FACTS,
  screenOf,
  tickRow,
  toAnswers,
  toTicks,
} from "../lib/screening";
import { sourceLabel } from "../lib/source-label";
import { sourceKind, whySource } from "../lib/why-source";
import type { Progress as Step } from "../server/read-page";
import { countedRules } from "./report/model";
import { Result } from "./ResultScreen";

interface Material {
  description: string;
  file?: File | undefined;
}
const fileProblem = (f: File) =>
  !/\.(pdf|docx)$/i.test(f.name)
    ? "Choose a .pdf or .docx file."
    : f.size > 2_000_000
      ? "That file is larger than 2 MB."
      : "";
/** The heading of each new step takes focus, so the keyboard and a screen reader follow along. */
export function useArrive<T extends HTMLElement>(key?: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, [key]);
  return ref;
}

/* ---------- start ---------- */
/** Invented tools, so someone can see the check work without a real tool at hand. They are described, not linked. */
const EXAMPLES = [
  {
    tool: "ScreenWise",
    company: "Fjord Talent GmbH",
    description:
      "ScreenWise ranks every job applicant from 1 to 100. Our staff see the ranking before they choose whom to invite. We use it, we did not build it.",
  },
  {
    tool: "Orchard Reply",
    company: "Orchard Home Ltd",
    description:
      "Orchard Reply is a chat window on our web shop. It writes a new answer to each customer who asks about an order.",
  },
  {
    tool: "Mood Watch",
    company: "Harbor Mill Foods",
    description:
      "Mood Watch reads the faces of our staff on the packing line and tells the manager how they feel during the shift.",
  },
] as const;
const MODES = ["Link", "File", "Describe"] as const;
type Mode = (typeof MODES)[number];

function FilePick({
  file,
  onPick,
  fault,
  onClear,
}: {
  file: File | undefined;
  onPick: (f: File) => void;
  fault?: string | undefined;
  onClear: () => void;
}) {
  const [over, setOver] = useState(false);
  if (file)
    return (
      <p className="picked">
        <span>
          <b>{file.name}</b> {Math.max(1, Math.round(file.size / 1000))} KB
        </span>
        <Btn small onClick={onClear}>
          Remove
        </Btn>
      </p>
    );
  return (
    <div>
      <label
        className="drop"
        data-over={over || undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer?.files[0];
          if (f) onPick(f);
        }}
      >
        <Icon name="doc" />
        <b>Drop a file here, or browse</b>
        <span>PDF or Word, up to 2 MB</span>
        <input
          type="file"
          accept=".pdf,.docx"
          aria-label="Choose a PDF or Word file"
          aria-invalid={fault ? true : undefined}
          aria-describedby={fault ? "file-f" : undefined}
          onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (f) onPick(f);
          }}
        />
      </label>
      <Fault id="file-f">{fault}</Fault>
    </div>
  );
}
export function Entry({
  flow,
  file,
  ready,
  returned,
  onStart,
}: {
  flow: Flow;
  file: File | undefined;
  ready: boolean;
  returned: boolean;
  onStart: (v: { tool: string; company: string; link: string } & Material) => void;
}) {
  const came = flow,
    heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  const [v, setV] = useState({
    tool: came?.tool ?? "",
    company: came?.company ?? "",
    link: came?.link ?? "",
    description: came?.description ?? "",
  });
  const [picked, setPicked] = useState(file),
    [mode, setMode] = useState<Mode>(
      !v.link && v.description ? "Describe" : !v.link && file ? "File" : "Link",
    );
  const [agreed, setAgreed] = useState(!!flow.tool),
    [faults, setFaults] = useState<Record<string, string | undefined>>({}),
    form = useRef<HTMLFormElement>(null);
  const [more, setMore] = useState(!!(v.link || v.description || file)),
    modes = useSlide<HTMLDivElement>(`${mode}${more}`, "label:has(input:checked)"); // the optional part is folded until it is needed
  const added =
    mode === "Link"
      ? v.link.trim().replace(/^https?:\/\//, "")
      : mode === "File"
        ? picked?.name
        : v.description.trim();
  const put = (k: keyof typeof v) => (e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
    setV({ ...v, [k]: e.currentTarget.value });
    setFaults({ ...faults, [k]: undefined });
  };
  function submit(e: FormEvent) {
    e.preventDefault();
    const wrong: Record<string, string | undefined> = entryProblems({
      ...v,
      link: mode === "Link" ? v.link : "",
    });
    if (!agreed) wrong.agreed = "Tick the box to continue.";
    setFaults(wrong);
    const first = ["tool", "company", "link", "agreed"].find((k) => wrong[k]);
    if (wrong.link) form.current!.querySelector<HTMLDetailsElement>(".extra")!.open = true; // opened here, so the field can take the focus at once
    if (first) {
      form.current!.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      return;
    }
    onStart({
      tool: v.tool.trim(),
      company: v.company.trim(),
      link: mode === "Link" ? v.link.trim() : "",
      description: mode === "Describe" ? v.description.trim() : "",
      file: mode === "File" ? picked : undefined,
    });
  }
  return (
    <div className="entry">
      <div className="entry-form">
        <h1 ref={heading} tabIndex={-1}>
          Which AI tool do you use?
        </h1>
        <p className="lead">A few questions show which EU AI Act rules apply.</p>
        <form ref={form} onSubmit={submit} noValidate>
          <div className="pair">
            <Field
              label="Tool name"
              name="tool"
              autoComplete="off"
              maxLength={80}
              value={v.tool}
              onChange={put("tool")}
              fault={faults.tool}
            />
            <Field
              label="Company name"
              name="company"
              autoComplete="off"
              maxLength={80}
              value={v.company}
              onChange={put("company")}
              fault={faults.company}
            />
          </div>
          <details className="extra" open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
            <summary>
              <h2>Add its page</h2>
              <small>{!more && added ? added : "Optional"}</small>
            </summary>
            <div className="extra-in">
              <p className="hint">We read it and suggest answers.</p>
              <fieldset className="modes">
                <legend className="sr">What to add</legend>
                <div className="seg seg-slide" ref={modes}>
                  {MODES.map((m) => (
                    <label key={m}>
                      <input
                        type="radio"
                        name="mode"
                        checked={mode === m}
                        onChange={() => {
                          setMode(m);
                          setFaults({});
                        }}
                      />
                      <span>{m}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {mode === "Link" ? (
                <Field
                  label="Link to the tool page"
                  name="link"
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  autoComplete="off"
                  maxLength={2000}
                  value={v.link}
                  onChange={put("link")}
                  fault={faults.link}
                  wide
                />
              ) : mode === "File" ? (
                <FilePick
                  file={picked}
                  fault={faults.file}
                  onClear={() => setPicked(undefined)}
                  onPick={(f) => {
                    const w = fileProblem(f);
                    setFaults({ ...faults, file: w });
                    if (!w) setPicked(f);
                  }}
                />
              ) : (
                <Field
                  label="What does the tool do?"
                  name="description"
                  as="textarea"
                  rows={3}
                  placeholder="A few words"
                  maxLength={2000}
                  value={v.description}
                  onChange={put("description")}
                  wide
                />
              )}
            </div>
          </details>
          <div className="consent">
            <Tick
              name="agreed"
              checked={agreed}
              aria-invalid={faults.agreed ? true : undefined}
              aria-describedby={faults.agreed ? "agreed-f" : undefined}
              onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
                setAgreed(e.currentTarget.checked);
                setFaults({ ...faults, agreed: undefined });
              }}
              label={
                <>
                  I agree to the{" "}
                  <a href="/terms" target="_blank">
                    terms
                  </a>{" "}
                  and the{" "}
                  <a href="/privacy" target="_blank">
                    privacy policy
                  </a>
                  : AI reads what I add, and I use invented company details (prototype).
                </>
              }
            />
            <Fault id="agreed-f">{faults.agreed}</Fault>
            <details>
              <summary>How your details are used</summary>
              <p>
                A link, file or description you add is sent to our server and may be read by an
                outside AI provider. While you answer, your answers are held in this browser tab.
                When you reach a result, a copy is kept for our experts unless you untick that
                before you see it. It goes into their queue only if you send it. Making the PDF
                sends your answers to our server too.
              </p>
            </details>
          </div>
          <Btn kind="main" type="submit" disabled={!ready}>
            Check this tool
          </Btn>
        </form>
      </div>
      <aside className="entry-side" aria-labelledby="try">
        <p className="entry-n">
          <b>{COUNT}</b>rules to check
        </p>
        <h2 id="try">No tool at hand? Try an invented one.</h2>
        <ul>
          {EXAMPLES.map((p) => (
            <li key={p.tool}>
              <button
                type="button"
                onClick={() => {
                  setMode("Describe");
                  setMore(true);
                  setFaults({});
                  setV({ tool: p.tool, company: p.company, link: "", description: p.description });
                }}
              >
                <span>
                  <b>{p.tool}</b>
                  <small>{p.company}</small>
                </span>
                <Icon name="arrow" />
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

/* ---------- reading ---------- */
export function Reading({
  host,
  steps,
  onSkip,
}: {
  host: string;
  steps: readonly Step[];
  onSkip: () => void;
}) {
  const title = useArrive<HTMLHeadingElement>(),
    [s, setS] = useState(0),
    rows = stepRows(steps as Parameters<typeof stepRows>[0], host || undefined);
  useEffect(() => {
    const t = setInterval(() => setS((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <section className="reading">
      <div className="reading-ring stage">
        <Ring marks={"u".repeat(COUNT)} scan />
      </div>
      <h1 ref={title} tabIndex={-1}>
        Reading {host || "what you added"}
      </h1>
      <p className="lead">
        We look for facts that can save you time. What we find is only a suggestion: you choose
        every answer yourself.
      </p>
      <ol className="read-steps" aria-live="polite" aria-label="What has been read so far">
        {rows.map((r) => (
          <li key={r.key} data-state={r.state}>
            <span className="sr">{r.state === "done" ? "Done: " : "Now: "}</span>
            {r.text}
          </li>
        ))}
      </ol>
      <p className="hint">
        Waiting for {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
      </p>
      <p role="status">
        {s >= 20
          ? "This is taking longer than usual. You can skip and answer the questions yourself."
          : ""}
      </p>
      <Btn onClick={onSkip}>Skip, just ask me</Btn>
    </section>
  );
}
export function Found({
  host,
  pages,
  hints,
  onGo,
}: {
  host: string;
  pages: readonly string[];
  hints: readonly Hint[];
  onGo: () => void;
}) {
  const title = useArrive<HTMLHeadingElement>();
  return (
    <section className="found">
      <h1 ref={title} tabIndex={-1}>
        We read {host || "what you added"}
      </h1>
      <p className="lead">
        {pages.length > 0 && `${many(pages.length, "page")} read (${pages.join(", ")}). `}
        {many(hints.length, "thing")} found. These are suggestions: you choose every answer
        yourself.
      </p>
      <ul>
        {hints.map((h) => {
          const f = PAGE_FACTS.find((x) => x.id === h.factId),
            o = f?.options.find((x) => x.value === h.value);
          return f && o ? (
            <li key={h.factId}>
              <blockquote>“{h.quote}”</blockquote>
              <div>
                <p>{f.question}</p>
                <p className="found-so">Suggested: {answerText(f.id, o).title}</p>
              </div>
            </li>
          ) : null;
        })}
      </ul>
      <Btn kind="main" onClick={onGo}>
        Go to the questions
      </Btn>
    </section>
  );
}
function Describe({
  open,
  start,
  onClose,
  onSave,
}: {
  open: boolean;
  start: Material;
  onClose: () => void;
  onSave: (m: Material) => void;
}) {
  const [text, setText] = useState(start.description),
    [file, setFile] = useState(start.file),
    [fault, setFault] = useState("");
  return (
    <Dialog open={open} title="Tell us about the tool" onClose={onClose}>
      <FilePick
        file={file}
        fault={fault}
        onClear={() => setFile(undefined)}
        onPick={(f) => {
          const w = fileProblem(f);
          setFault(w);
          if (!w) setFile(f);
        }}
      />
      <Field
        as="textarea"
        rows={4}
        label="Or say what the tool does, in your own words"
        maxLength={2000}
        value={text}
        onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) =>
          setText(e.currentTarget.value)
        }
        placeholder="For example: it answers customers’ questions in a chat window on our website."
      />
      <p className="hint">
        This is read to suggest answers. You still choose every answer yourself. Use invented
        details only.
      </p>
      <div className="acts">
        <Btn
          kind="main"
          disabled={!file && !text.trim()}
          onClick={() => onSave({ description: text.trim(), file })}
        >
          Use this
        </Btn>
      </div>
    </Dialog>
  );
}
export function Notice({
  flow,
  file,
  onGo,
  onAdd,
  onLink,
}: {
  flow: Flow;
  file: File | undefined;
  onGo: () => void;
  onAdd: (m: Material) => void;
  onLink: () => void;
}) {
  const title = useArrive<HTMLHeadingElement>(),
    [adding, setAdding] = useState(false),
    { note, link } = flow;
  const off = note.startsWith("We can’t read pages right now"),
    unread = !/^We (read|took no)/.test(note);
  return (
    <section className="notice">
      <h1 ref={title} tabIndex={-1}>
        {!unread
          ? "No suggestions this time"
          : link
            ? "We could not read this page."
            : "We could not read that."}
      </h1>
      {link && <p className="num">{link}</p>}
      <p className="lead">{note}</p>
      <p className="hint">
        {off
          ? "Answer the questions. You choose every answer yourself anyway."
          : "Your result does not depend on this."}
      </p>
      <div className="acts">
        <Btn kind="main" onClick={onGo}>
          Ask me the questions
        </Btn>
        {!off && (
          <>
            <Btn onClick={onLink}>Try another link</Btn>
            <Btn onClick={() => setAdding(true)}>Describe the tool instead</Btn>
          </>
        )}
      </div>
      <Describe
        key={String(adding)}
        open={adding}
        start={{ description: flow.description, file }}
        onClose={() => setAdding(false)}
        onSave={onAdd}
      />
    </section>
  );
}

/* ---------- questions ---------- */
export function Sheet({
  title,
  help,
  ready: can,
  onSubmit,
  onBack,
  changing,
  children,
}: {
  title: string;
  help?: string | undefined;
  ready: boolean;
  onSubmit: () => void;
  onBack: () => void;
  changing: boolean;
  children: ReactNode;
}) {
  const head = useArrive<HTMLHeadingElement>();
  return (
    <form
      className="ask"
      onSubmit={(e) => {
        e.preventDefault();
        if (can) onSubmit();
      }}
    >
      <div className="ask-q" role="group" aria-labelledby="asked">
        <div className="ask-head">
          {changing && (
            <p className="changing" role="note">
              Changing this answer may bring up a few more questions, if it affects your report.
            </p>
          )}
          <h1 id="asked" ref={head} tabIndex={-1}>
            {title}
          </h1>
          {help && <p className="ask-help">{help}</p>}
        </div>
        <div className="ask-a">
          <div className="options">{children}</div>
          <div className="ask-go">
            <Btn back onClick={onBack}>
              Back
            </Btn>
            <Btn kind="main" type="submit" disabled={!can}>
              Continue
            </Btn>
          </div>
        </div>
      </div>
    </form>
  );
}
/* ---------- the ring beside the questions ---------- */
const VERDICTS: Record<string, Verdict> = { a: "applies", u: "cannot-tell", d: "does-not-apply" };
/** All 47 rules, each in its own place. It changes only after an answer is given, never before: nobody should pick an answer for its effect. */
export function Standing({ flow }: { flow: Flow }) {
  const rules = useMemo(
      () => countedRules({ obligations: evaluateFullRules(flow.answers) }),
      [flow.answers],
    ),
    marks = marksOf(rules),
    before = useRef(marks),
    [said, setSaid] = useState(""),
    [on, setOn] = useState<number>(),
    [open, setOpen] = useState(false);
  const n = (m: string) => [...marks].filter((x) => x === m).length;
  useEffect(() => {
    const old = before.current;
    before.current = marks;
    if (old === marks) return;
    const off = [...marks].filter((m, i) => m === "d" && old[i] !== "d").length,
      back = [...marks].filter((m, i) => m !== "d" && old[i] === "d").length,
      add = [...marks].filter((m, i) => m === "a" && old[i] !== "a").length;
    setSaid(
      [
        off && `${many(off, "rule")} ruled out.`,
        back && `${many(back, "rule")} open again.`,
        add && `${many(add, "rule")} ${add === 1 ? "applies" : "apply"} so far.`,
      ]
        .filter(Boolean)
        .join(" "),
    );
  }, [marks]);
  return (
    <section className="tray" aria-labelledby="tray">
      <Glow />
      <h2 id="tray" className="sr">
        {n("u")} of {marks.length} rules still open
      </h2>
      <Dial marks={marks} on={on} onHover={setOn}>
        {on === undefined ? (
          <>
            <b>{n("u") || n("a")}</b>
            <span>{n("u") ? "still open" : n("a") === 1 ? "applies" : "apply"}</span>
          </>
        ) : (
          <>
            <span className="dial-name">{ruleTitle(rules[on]!.ruleId)}</span>
            <span>{WORD[VERDICTS[marks[on]!]!]}</span>
          </>
        )}
      </Dial>
      <p className="tray-said" role="status">
        {said}
      </p>
      <Btn small kind="quiet" onClick={() => setOpen(true)}>
        See the rules
      </Btn>
      <Dialog open={open} side title="The rules" onClose={() => setOpen(false)}>
        <p className="hint">
          {[
            n("a") && `${n("a")} ${n("a") === 1 ? "applies" : "apply"} so far`,
            n("u") && `${n("u")} open`,
            n("d") && `${n("d")} ruled out`,
          ]
            .filter(Boolean)
            .join(", ")}
          .
        </p>
        <div className="families">
          {FAMILIES.map(([name, at]) => {
            const c = (m: string) => at.filter((i) => marks[i] === m).length;
            return (
              <details key={name} name="family">
                <summary>
                  <span>{name}</span>
                  <small>
                    {[
                      c("a") && `${c("a")} ${c("a") === 1 ? "applies" : "apply"}`,
                      c("u") && `${c("u")} open`,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Ruled out"}
                  </small>
                </summary>
                <ul>
                  {at.map((i) => (
                    <li key={i}>
                      <Mark verdict={VERDICTS[marks[i]!]!} />
                      <span>
                        {shortTitle(rules[i]!.ruleId)}
                        <span className="sr">, {WORD[VERDICTS[marks[i]!]!]}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </Dialog>
    </section>
  );
}
/** `read` is true when something they added was really read: only then can we say it does not mention this. */
function Why({
  fact,
  host,
  hint,
  read,
}: {
  fact: Fact;
  host: string;
  hint?: Hint | undefined;
  read: boolean;
}) {
  const source = whySource(fact);
  return (
    <section className="why" aria-labelledby="why">
      <header>
        <h2 id="why">Why we ask</h2>
        {source && (
          <a className="why-law" href={source.sourceUrl} target="_blank" rel="noreferrer">
            {sourceLabel(source.title)}
            <span className="sr">, {sourceKind(source)}</span>
          </a>
        )}
      </header>
      <p>{fact.why}</p>
      {!hint && <p>{read ? "Nothing we read mentions this." : "Nothing to quote yet."}</p>}
      {hint && (
        <blockquote>
          <small>{host ? "Found on your page" : "Found in what you added"}</small>“{hint.quote}”
        </blockquote>
      )}
    </section>
  );
}
function Question({
  flow,
  fact,
  onAnswer,
  onBack,
}: {
  flow: Flow;
  fact: Fact;
  onAnswer: (v: string) => void;
  onBack: () => void;
}) {
  const [value, setValue] = useState(flow.memory[fact.id] ?? ""),
    hint = hintFor(flow, fact.id);
  return (
    <Sheet
      title={fact.question}
      help={fact.help}
      ready={!!value}
      onSubmit={() => onAnswer(value)}
      onBack={onBack}
      changing={flow.editing?.from === "review"}
    >
      {fact.options.map((o) => {
        const t = answerText(fact.id, o);
        return (
          <label className="option" key={o.value}>
            <input
              type="radio"
              name={fact.id}
              value={o.value}
              checked={value === o.value}
              onChange={() => setValue(o.value)}
            />
            <span>
              <b>{t.title}</b>
              {hint?.value === o.value && <em>Suggested</em>}
              {adds(t) && <small>{t.detail}</small>}
            </span>
          </label>
        );
      })}
      {hint && value && value !== hint.value && (
        <p className="differs" role="status">
          Your text points to another answer. Yours counts.
        </p>
      )}
    </Sheet>
  );
}
function Screening({
  flow,
  onAnswer,
  onBack,
}: {
  flow: Flow;
  onAnswer: (v: Answers, ticked: readonly string[]) => void;
  onBack: () => void;
}) {
  const seen = SCREENING_FACTS.every((f) => flow.memory[f.id] !== undefined),
    saved = seen ? toTicks(flow.memory, flow.ticked) : { rows: [], unsure: [] };
  const [rows, setRows] = useState<readonly string[]>(saved.rows),
    [unsure, setUnsure] = useState<readonly string[]>(saved.unsure),
    [none, setNone] = useState(seen && !saved.rows.length && !saved.unsure.length);
  return (
    <Sheet
      title="Does your tool do any of these?"
      help="The EU bans these uses, with narrow exceptions. Most tools do none of them. Tick only what yours does."
      ready={none || rows.length > 0 || unsure.length > 0}
      onSubmit={() => onAnswer(toAnswers({ rows, unsure }), rows)}
      onBack={onBack}
      changing={flow.editing?.from === "review"}
    >
      <label className="option option-none">
        <input
          type="checkbox"
          name="none"
          checked={none}
          onChange={() => {
            setNone(!none);
            setRows([]);
            setUnsure([]);
          }}
        />
        <span>
          <b>None of these</b>
        </span>
      </label>
      <div className="groups">
        {GROUPS.map((g) => (
          <fieldset key={g.factId}>
            <legend>{g.title}</legend>
            {g.rows.map(([value, label]) => {
              const key = `${g.factId}.${value}`;
              return (
                <Tick
                  key={key}
                  name={g.factId}
                  value={key}
                  checked={rows.includes(key)}
                  onChange={() => {
                    setNone(false);
                    setRows(tickRow(rows, key));
                    setUnsure(unsure.filter((x) => x !== g.factId));
                  }}
                  label={
                    <>
                      {label}
                      {flow.hints.some((h) => h.factId === g.factId && h.value === value) && (
                        <em> Suggested</em>
                      )}
                    </>
                  }
                />
              );
            })}
            <Tick
              value={`${g.factId}.unsure`}
              checked={unsure.includes(g.factId)}
              onChange={() => {
                setNone(false);
                const has = unsure.includes(g.factId);
                setUnsure(has ? unsure.filter((x) => x !== g.factId) : [...unsure, g.factId]);
                if (!has) setRows(rows.filter((r) => !r.startsWith(`${g.factId}.`)));
              }}
              label={
                <span className="unsure">
                  I don’t know<span className="sr"> about {g.title.toLowerCase()}</span>
                </span>
              }
            />
          </fieldset>
        ))}
      </div>
    </Sheet>
  );
}

const WhyBanned = () => (
  <section className="why" aria-labelledby="why">
    <header>
      <h2 id="why">Why we ask</h2>
    </header>
    <p>Nobody may use AI in the EU for these.</p>
    <details>
      <summary>What the law says</summary>
      {SCREENING_FACTS.map((f) => (
        <p key={f.id}>{f.why}</p>
      ))}
    </details>
  </section>
);

/* ---------- answers, review ---------- */
export function AnswerList({
  flow,
  onChange,
}: {
  flow: Flow;
  onChange?: ((id: string) => void) | undefined;
}) {
  const seen = new Set<string>(),
    groups: [string, string[]][] = [];
  for (const id of flow.order) {
    const s = screenOf(id);
    if (seen.has(s)) continue;
    seen.add(s);
    const name = STEP_NAMES[factById(id)!.step],
      g = groups.find(([n]) => n === name);
    if (g) g[1].push(id);
    else groups.push([name, [id]]);
  }
  if (!groups.length) return <p>Nothing answered yet.</p>;
  return (
    <>
      {groups.map(([name, ids]) => (
        <section className="answers" key={name} aria-label={name}>
          <h2>{name}</h2>
          <dl>
            {ids.map((id) => {
              const f = factById(id)!,
                screen = screenOf(id) === SCREENING,
                t = screen ? toTicks(flow.answers, flow.ticked) : undefined,
                value = flow.answers[id]!,
                o = f.options.find((x) => x.value === value)!,
                open = screen ? !t!.rows.length && t!.unsure.length > 0 : value === "unknown";
              const said = screen
                ? t!.rows.length
                  ? GROUPS.flatMap((g) =>
                      g.rows
                        .filter(([v]) => t!.rows.includes(`${g.factId}.${v}`))
                        .map(([, l]) => l),
                    ).join("; ")
                  : t!.unsure.length
                    ? `I don’t know: ${GROUPS.filter((g) => t!.unsure.includes(g.factId))
                        .map((g) => g.title.toLowerCase())
                        .join(", ")}`
                    : "None of these"
                : answerText(id, o).title;
              const q = screen ? "Does your tool do any of these banned uses?" : f.question;
              return (
                <div key={id}>
                  <dt>{q}</dt>
                  <dd className={open ? "open" : ""}>
                    {open && <Mark verdict="cannot-tell" />} {said}
                    {hintFor(flow, id)?.value === value && <small>Your page says so too</small>}
                  </dd>
                  {onChange && (
                    <dd className="answers-do">
                      <Btn
                        small
                        kind="quiet"
                        aria-label={`Change: ${q}`}
                        onClick={() => onChange(id)}
                      >
                        Change
                      </Btn>
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
        </section>
      ))}
    </>
  );
}
export function Review({
  flow,
  onChange,
  onConfirm,
  onBack,
}: {
  flow: Flow;
  onChange: (id: string) => void;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const title = useArrive<HTMLHeadingElement>(),
    [keep, setKeep] = useState(keepsCopy);
  return (
    <section className="review">
      <header>
        <h1 ref={title} tabIndex={-1}>
          Check your answers
        </h1>
        <p className="lead">Your result is built from these. Change any that are wrong.</p>
      </header>
      <AnswerList flow={flow} onChange={onChange} />
      <Tick
        checked={keep}
        onChange={(e: ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => {
          setKeep(e.currentTarget.checked);
          setKeepCopy(e.currentTarget.checked);
        }}
        label="Let our experts keep a copy of this result: your answers, company and tool name, page address and quoted words."
      />
      <div className="ask-go">
        <Btn back onClick={onBack}>
          Back
        </Btn>
        <Btn kind="main" onClick={onConfirm}>
          Looks right, show my result
        </Btn>
      </div>
    </section>
  );
}

/* ---------- the frame ---------- */
/** One count for the whole check: the section you are in, of all of them. A section nothing was asked in says so. */
export function Rail({
  current,
  asked: steps_,
}: {
  current: LegalTestStep | undefined;
  asked: readonly LegalTestStep[];
}) {
  const steps = stepStates(current),
    now = steps.findIndex((s) => s.state === "current"),
    asked = new Set(steps_),
    none = (s: (typeof steps)[number]) => s.state === "done" && !asked.has(s.step);
  return (
    <nav className="rail" aria-label="Progress">
      <p className="rail-now">
        {now < 0 ? (
          "All sections answered"
        ) : (
          <>
            <b>{STEP_NAMES[steps[now]!.step]}</b> Section {now + 1} of {steps.length}
          </>
        )}
      </p>
      <ol style={{ "--n": steps.length } as CSSProperties}>
        {steps.map((s) => (
          <li
            key={s.step}
            data-state={none(s) ? "skipped" : s.state}
            aria-current={s.state === "current" ? "step" : undefined}
          >
            {STEP_NAMES[s.step]}
            {none(s) ? (
              <small>
                <span className="sr">, </span>not needed
              </small>
            ) : (
              <span className="sr">
                {{ done: ", done", current: ", now", upcoming: ", still to come" }[s.state]}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
function StartOver({ onYes, full }: { onYes: () => void; full: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Start over
      </button>
      <Dialog open={open} title="Start over?" onClose={() => setOpen(false)}>
        <p>
          <b>Your answers will be deleted.</b>
          {full && " Save or download the report first if you want to keep it."}
        </p>
        <div className="acts">
          <Btn
            kind="stop"
            onClick={() => {
              setOpen(false);
              onYes();
            }}
          >
            Delete and start over
          </Btn>
          <Btn onClick={() => setOpen(false)}>Keep my answers</Btn>
        </div>
      </Dialog>
    </>
  );
}
function YourAnswers({ flow }: { flow: Flow }) {
  const [open, setOpen] = useState(false),
    p = profile(flow),
    role = roleName(flow.answers);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Your answers
      </button>
      <Dialog open={open} side title="Your answers" onClose={() => setOpen(false)}>
        <p>
          {flow.tool}
          {flow.company && ` at ${flow.company}`}
          {role && ` · ${role}`}
        </p>
        <h3>So far</h3>
        <dl className="profile">
          {[...p.company, ...p.tool]
            .filter((r) => r.state !== "suggested")
            .map((r) => (
              <div key={r.id}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
        </dl>
        {!flow.order.length && <p>Fills in as you answer.</p>}
        <AnswerList flow={flow} />
      </Dialog>
    </>
  );
}
const KEY = "aag-flow";
/** A file as base64, for the JSON request. */
function encode(file: File | undefined): Promise<string> {
  if (!file) return Promise.resolve("");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("The file could not be read"));
    reader.readAsDataURL(file);
  });
}
/** Reading storage throws when the browser blocks site data. */
const stored = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};
/** Changes the page while the parts that have a name move to their new place. */
function morph(change: () => void) {
  if (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !document.startViewTransition ||
    document.hidden
  )
    return change();
  const t = document.startViewTransition(async () => {
    change();
    await new Promise((r) => setTimeout(r));
  });
  t.ready.catch(() => {});
  t.finished.catch(() => {});
}
export function Check() {
  const who = useWho();
  const [flow, setFlow] = useState<Flow>(EMPTY_FLOW),
    [loaded, setLoaded] = useState(false),
    [returned, setReturned] = useState(false),
    [resumed, setResumed] = useState(false);
  const [file, setFile] = useState<File>(),
    [steps, setSteps] = useState<readonly Step[]>([]),
    [found, setFound] = useState(false);
  // An unfinished check found in this tab: said once, on the screen it comes back to.
  useEffect(() => {
    const was = restore(stored());
    setResumed(was.started && !was.confirmed && !!was.tool);
    setFlow(was);
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(flow));
    } catch {
      /* storage is blocked or full: only a reload loses the check */
    }
  }, [flow, loaded]);
  // The file itself is never saved with the answers.
  const attached = useRef<File | undefined>(undefined);
  const { reading, link, description, tool } = flow;
  // Read once per start. Skipping or starting over aborts the request.
  useEffect(() => {
    if (!reading) return;
    const abort = new AbortController();
    setSteps([]);
    setFound(false);
    void encode(attached.current)
      .then((data) =>
        fetch("/api/read-page", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/x-ndjson" },
          body: JSON.stringify({ url: link, description, file: data, tool }),
          signal: abort.signal,
        }),
      )
      .then((response) =>
        readReply(response, (step) => {
          if (!abort.signal.aborted) setSteps((now) => [...now, step]);
        }),
      )
      .catch(() => undefined)
      .then((reply) => {
        if (abort.signal.aborted) return;
        setFlow((now) => finishReading(now, reply));
        const hints = (reply as { hints?: unknown } | undefined)?.hints;
        setFound(Array.isArray(hints) && hints.length > 0 && !!link);
      });
    return () => abort.abort();
  }, [reading, link, description, tool]);
  // The browser's own Back button steps back inside the flow instead of leaving the page.
  const latest = useRef(flow);
  latest.current = flow;
  const started = flow.started;
  useEffect(() => {
    if (!started) return;
    const guard = () => history.state?.aag || history.pushState({ aag: true }, "");
    guard();
    const onPop = () => {
      const next = goBack(latest.current);
      if (next.started) guard();
      setReturned(true);
      setFlow(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [started]);
  const at = view(flow),
    host = URL.canParse(flow.link) ? new URL(flow.link).hostname : flow.link || undefined;
  const pages = useMemo(
    () => [
      ...new Set(steps.flatMap((s) => (s.step === "chose" ? [] : "path" in s ? [s.path] : []))),
    ],
    [steps],
  );
  // Every new screen starts at its top and says nothing about the one before.
  const screen = at.kind === "question" ? screenOf(at.fact.id) : at.kind,
    shown = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded) return;
    if (shown.current !== null && shown.current !== screen) {
      setResumed(false);
      if (scrollY > 60) scrollTo({ top: 0, behavior: "instant" });
      // On a desktop the middle of the page scrolls by itself, so it goes back to its top too.
      document.getElementById("main")?.scrollTo({ top: 0, behavior: "instant" });
    }
    shown.current = screen;
  }, [screen, loaded]);
  // A change made from the result goes straight back to it, without confirming again.
  const fromResult = useRef(false);
  useEffect(() => {
    if (!fromResult.current || at.kind !== "check") return;
    fromResult.current = false;
    setFlow({ ...flow, confirmed: true });
  }, [at.kind, flow]);
  const back = () => {
    setReturned(true);
    setFound(false);
    setFlow(goBack(flow));
  };
  const change = (id: string) => {
    fromResult.current ||= at.kind === "result";
    setFlow(edit(flow, id));
  };
  const over = () => {
    fromResult.current = false;
    newCheck();
    setReturned(true);
    attached.current = undefined;
    setFile(undefined);
    setFound(false);
    setFlow(EMPTY_FLOW);
  };
  function start({
    file: chosen,
    ...values
  }: Material & { tool: string; company: string; link: string }) {
    const same = values.tool === flow.tool && values.company === flow.company;
    const newText =
      !same ||
      values.link !== flow.link ||
      values.description !== flow.description ||
      chosen !== attached.current;
    const reread =
      !!(values.link || values.description || chosen) && (newText || !flow.order.length);
    attached.current = chosen;
    setFile(chosen);
    // Coming back to the start page keeps the answers for the same tool. Another tool is another check.
    if (!same) newCheck();
    const kept = same ? flow : EMPTY_FLOW,
      first = screens(kept.order)[0];
    setFlow({
      ...kept,
      ...values,
      started: true,
      reading: reread,
      ...(newText ? { hints: [], disagreed: [], model: "", note: "", acknowledged: false } : {}),
      confirmed: false,
      editing: first ? { screen: first, from: "walk" } : null,
    });
  }
  let body: ReactNode;
  if (at.kind === "entry")
    body = (
      <Entry
        key={loaded ? "ready" : "loading"}
        ready={loaded}
        returned={returned}
        flow={flow}
        file={file}
        onStart={start}
      />
    );
  else if (at.kind === "reading")
    body = (
      <Reading
        host={host ?? ""}
        steps={steps}
        onSkip={() => setFlow({ ...flow, reading: false, acknowledged: true })}
      />
    );
  else if (at.kind === "notice")
    body = (
      <Notice
        flow={flow}
        file={file}
        onGo={() => setFlow({ ...flow, acknowledged: true })}
        onAdd={(m) => {
          attached.current = m.file;
          setFile(m.file);
          setFlow({ ...flow, link: "", description: m.description, note: "", reading: true });
        }}
        onLink={() => {
          setReturned(true);
          setFlow({
            ...flow,
            started: false,
            reading: false,
            note: "",
            acknowledged: false,
            hints: [],
            editing: null,
          });
        }}
      />
    );
  else if (found && at.kind === "question")
    body = (
      <Found host={host ?? ""} pages={pages} hints={flow.hints} onGo={() => setFound(false)} />
    );
  else if (at.kind === "question")
    body =
      screen === SCREENING ? (
        <Screening
          key={SCREENING}
          flow={flow}
          onBack={back}
          onAnswer={(v, t) => setFlow(answerScreen(flow, v, t))}
        />
      ) : (
        <Question
          key={at.fact.id}
          flow={flow}
          fact={at.fact}
          onBack={back}
          onAnswer={(v) => setFlow(answer(flow, at.fact.id, v))}
        />
      );
  else if (at.kind === "check")
    body = (
      <Review
        flow={flow}
        onBack={back}
        onChange={change}
        onConfirm={() => morph(() => setFlow({ ...flow, confirmed: true }))}
      />
    );
  else
    body = (
      <Result
        flow={flow}
        result={at.result}
        check={checkId()}
        onChange={change}
        onBack={back}
        onAsked={() => setFlow({ ...flow, expertRequested: true })}
      />
    );
  const walking = (at.kind === "question" && !found) || at.kind === "check";
  return (
    <div className={`check check-${at.kind}${walking ? " check-walk" : ""}`}>
      {at.kind !== "result" && <Glow className="check-glow stage" edge />}
      <div className="window">
        <header className="cbar">
          <Wordmark />
          <p className="cbar-tool">
            {at.kind !== "entry" && (
              <>
                {flow.tool}
                {flow.company && (
                  <span>
                    {" "}
                    at <em>{flow.company}</em>
                  </span>
                )}
              </>
            )}
          </p>
          <div>
            {at.kind !== "entry" && (
              <>
                <YourAnswers flow={flow} />
                <StartOver onYes={over} full={at.kind === "result"} />
              </>
            )}
            {who ? (
              whoLinks(who).map((l) => (
                <Link key={l.href} href={l.href}>
                  {l.label}
                </Link>
              ))
            ) : (
              <span className="who-hold" aria-hidden="true">
                Sign in
              </span>
            )}
          </div>
        </header>
        {walking && (
          <Rail
            current={at.kind === "question" ? at.fact.step : undefined}
            asked={flow.order.map((id) => factById(id)!.step)}
          />
        )}
        <main id="main" tabIndex={-1}>
          {walking ? (
            <div className="walk">
              <div className="walk-q">
                {resumed && (
                  <p className="resumed" role="status">
                    Picking up your check of {flow.tool}. Use “Start over” above to clear it.
                  </p>
                )}
                {body}
              </div>
              <aside className="walk-side" aria-label="Where you stand">
                <Standing flow={flow} />
                {at.kind === "question" &&
                  (screen === SCREENING ? (
                    <WhyBanned />
                  ) : (
                    <Why
                      fact={at.fact}
                      host={host ?? ""}
                      hint={hintFor(flow, at.fact.id)}
                      read={flow.model !== ""}
                    />
                  ))}
              </aside>
            </div>
          ) : (
            body
          )}
        </main>
        <footer className="cfoot">
          Indicative assessment, not legal advice.
          {flow.order.length > 0 && ` ${many(screens(flow.order).length, "answer")} so far.`}
        </footer>
      </div>
    </div>
  );
}
