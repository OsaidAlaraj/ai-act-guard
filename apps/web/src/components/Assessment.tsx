"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  EMPTY_FLOW,
  answer,
  answerScreen,
  edit,
  estimateRemaining,
  finishReading,
  goBack,
  hintFor,
  restore,
  screens,
  view,
  type Flow,
} from "../lib/flow";
import { SCREENING, SCREENING_FACTS, screenOf } from "../lib/screening";
import { checkId, newCheck } from "../lib/check-id";
import { readReply } from "../lib/read-stream";
import type { Progress as ReadStep } from "../server/read-page";
import { Entry, type EntryValues } from "./Entry";
import Link from "next/link";
import { FlowWindow } from "./FlowWindow";
import { Logo } from "./Logo";
import { Why, AlreadyAnswered } from "./Why";
import "../app/keel-question.css";
import { StartOver } from "./StartOver";
import { Changing } from "./Changing";

// Nothing past the start page is needed for the first paint.
const loadAnswers = () => import("./Answers").then((module) => module.Answers);
const loadProgress = () => import("./Progress").then((module) => module.Progress);
const loadQuestion = () => import("./Question").then((module) => module.Question);
const loadScreening = () => import("./Screening").then((module) => module.Screening);
const loadReading = () => import("./Reading").then((module) => module.Reading);
const loadNotice = () => import("./Reading").then((module) => module.Notice);
const loadCheck = () => import("./CheckPanel").then((module) => module.CheckPanel);
const loadProfile = () => import("./Profile").then((module) => module.Profile);
const loadResult = () => import("./Result").then((module) => module.Result);
const Answers = dynamic(loadAnswers);
const Progress = dynamic(loadProgress);
const Question = dynamic(loadQuestion);
const Screening = dynamic(loadScreening);
const Reading = dynamic(loadReading, { loading: () => <p role="status">Reading…</p> });
const Notice = dynamic(loadNotice);
const Found = dynamic(() => import("./Reading").then((module) => module.Found));
const CheckPanel = dynamic(loadCheck);
const Result = dynamic(loadResult);
const Profile = dynamic(loadProfile);

// Kept in this tab only, so a reload does not lose the answers.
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
function stored(): string | null {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function Assessment() {
  const [flow, setFlow] = useState<Flow>(EMPTY_FLOW);
  const [loaded, setLoaded] = useState(false);
  const [returned, setReturned] = useState(false);
  // The open section of the review, kept while one answer is being changed.
  const [section, setSection] = useState("");

  useEffect(() => {
    setFlow(restore(stored()));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(flow));
    } catch {
      // Storage blocked or full: the flow goes on, only a reload loses it.
    }
  }, [flow, loaded]);

  // Fetch the flow screens once the browser is idle, so Start stays instant.
  useEffect(() => {
    const id = window.setTimeout(() => {
      void Promise.all(
        [
          loadAnswers,
          loadProgress,
          loadQuestion,
          loadScreening,
          loadReading,
          loadCheck,
          loadResult,
          loadProfile,
        ].map((load) => load()),
      );
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // Read the page once per start. Skipping or starting over aborts the request.
  const { reading, link, description, tool } = flow;
  // The file itself is never saved with the answers.
  const attached = useRef<File | undefined>(undefined);
  // What the server reports while it reads, and whether the findings are still being shown.
  const [steps, setSteps] = useState<readonly ReadStep[]>([]);
  const [found, setFound] = useState(false);
  useEffect(() => {
    if (!reading) return;
    const abort = new AbortController();
    setSteps([]);
    setFound(false);
    void encode(attached.current)
      .then((file) =>
        fetch("/api/read-page", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/x-ndjson" },
          body: JSON.stringify({ url: link, description, file, tool }),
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
    // One spare history entry while inside the flow, never a pile of them.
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

  const current = view(flow);

  // Which way the last move went: fewer answers than the screen before means going back.
  const [move, setMove] = useState({ screen: "", answered: 0, back: false });
  // Every new screen starts at its top.
  const screen = current.kind === "question" ? screenOf(current.fact.id) : current.kind;
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded) return;
    if (shown.current !== null && shown.current !== screen) window.scrollTo({ top: 0 });
    shown.current = screen;
  }, [screen, loaded]);

  // A change made from the result goes straight back to it, without confirming again.
  const fromResult = useRef(false);
  useEffect(() => {
    if (!fromResult.current || current.kind !== "check") return;
    fromResult.current = false;
    setFlow({ ...flow, confirmed: true });
  }, [current.kind, flow]);

  const back = () => {
    setReturned(true);
    setFlow(goBack(flow));
  };
  const change = (id: string) => {
    fromResult.current ||= current.kind === "result";
    setFlow(edit(flow, id));
  };

  function start({ file, ...values }: EntryValues) {
    const same = values.tool === flow.tool && values.company === flow.company;
    const newText =
      !same ||
      values.link !== flow.link ||
      values.description !== flow.description ||
      file !== attached.current;
    const reread = !!(values.link || values.description || file) && (newText || !flow.order.length);
    attached.current = file;
    // Coming back to the start page keeps the answers for the same tool.
    // Another tool is another check.
    if (!same) newCheck();
    const kept = same ? flow : EMPTY_FLOW;
    const first = screens(kept.order)[0];
    setFlow({
      ...kept,
      ...values,
      started: true,
      reading: reread,
      // Suggestions from removed material go with it.
      ...(newText ? { hints: [], disagreed: [], model: "", note: "", acknowledged: false } : {}),
      confirmed: false,
      editing: first ? { screen: first, from: "walk" } : null,
    });
  }

  if (current.kind === "entry") {
    return (
      <FlowWindow where="Check a tool">
        <Entry
          key={loaded ? "ready" : "loading"}
          ready={loaded}
          returned={returned}
          initial={{ ...flow, file: attached.current }}
          onStart={start}
        />
      </FlowWindow>
    );
  }

  const list = screens(flow.order);
  const at = current.kind === "question" ? list.indexOf(screen) : -1;
  const answered = at >= 0 ? at : list.length;
  if (screen !== move.screen)
    setMove({ screen, answered, back: move.screen !== "" && answered < move.answered });
  // Screens still to come, plus those already behind.
  const total = list.length + estimateRemaining(flow.answers);
  const host = URL.canParse(flow.link) ? new URL(flow.link).hostname : flow.link || undefined;
  const startOver = (
    <StartOver
      flow={flow}
      finished={current.kind === "result"}
      onStartOver={() => {
        fromResult.current = false;
        newCheck();
        setReturned(true);
        attached.current = undefined;
        setFlow(EMPTY_FLOW);
      }}
    />
  );

  if (current.kind === "result") {
    return (
      <div className="shell">
        <header className="top">
          <p className="brand">
            <Link href="/" className="brand-home" aria-label="Keel, front page">
              <Logo /> <span>Keel</span>
            </Link>
          </p>
          <div className="tools">
            <Answers flow={flow} onChange={change} />
            {startOver}
          </div>
        </header>
        <main className="wide" data-back={move.back || undefined}>
          <Result
            flow={flow}
            result={current.result}
            check={checkId()}
            onChange={change}
            onAskExpert={() => setFlow({ ...flow, expertRequested: true })}
          />
        </main>
        <footer className="foot">AI-generated indicative assessment. Not legal advice.</footer>
      </div>
    );
  }

  const fact = current.kind === "question" ? current.fact : undefined;
  // The screening card asks several questions at once: its side column follows the first.
  // It names no single Article, so it gets no chip: each use's Article is under the choices.
  const whyFact =
    fact && screen === SCREENING
      ? {
          ...SCREENING_FACTS[0]!,
          why: "The EU AI Act bans these uses outright. “What the law says”, under the choices, gives the Article behind each one.",
        }
      : fact;
  const whyHint = fact
    ? screen === SCREENING
      ? flow.hints.find((h) => screenOf(h.factId) === SCREENING)
      : hintFor(flow, fact.id)
    : undefined;
  const where =
    current.kind === "question"
      ? "Questions"
      : current.kind === "check"
        ? "Check your answers"
        : "Reading";

  const screenBody = (
    <>
      {current.kind === "question" && !found && (
        <Changing.Provider value={flow.editing?.from === "review"}>
          {screen === SCREENING ? (
            <Screening
              key={SCREENING}
              previous={flow.memory}
              hints={flow.hints}
              ticked={flow.ticked}
              onAnswer={(values, ticked) => setFlow(answerScreen(flow, values, ticked))}
              onBack={back}
            />
          ) : (
            <Question
              key={current.fact.id}
              fact={current.fact}
              previous={flow.memory[current.fact.id]}
              hint={hintFor(flow, current.fact.id)}
              onAnswer={(value) => setFlow(answer(flow, current.fact.id, value))}
              onBack={back}
            />
          )}
        </Changing.Provider>
      )}
      {found && current.kind === "question" && (
        <Found
          host={host}
          pages={[
            ...new Set(
              steps.flatMap((s) => (s.step === "chose" ? [] : "path" in s ? [s.path] : [])),
            ),
          ]}
          hints={flow.hints}
          onContinue={() => setFound(false)}
        />
      )}
      {current.kind === "reading" && (
        <Reading
          host={host}
          steps={steps}
          onSkip={() => setFlow({ ...flow, reading: false, acknowledged: true })}
        />
      )}
      {current.kind === "notice" && (
        <Notice
          note={flow.note}
          link={flow.link}
          onContinue={() => setFlow({ ...flow, acknowledged: true })}
          onTryLink={() => {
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
          value={{ description: flow.description, file: attached.current }}
          onAdd={({ file, description }) => {
            attached.current = file;
            setFlow({ ...flow, link: "", description, note: "", reading: true });
          }}
        />
      )}
      {current.kind === "check" && (
        <CheckPanel
          flow={flow}
          section={section}
          onSection={setSection}
          onChange={change}
          onConfirm={() => setFlow({ ...flow, confirmed: true })}
        />
      )}
    </>
  );

  return (
    <FlowWindow
      subject={flow.tool && flow.company ? `${flow.tool} at ${flow.company}` : undefined}
      where={where}
      actions={
        <>
          {/* The checkpoint already lists every answer with a Change button: one place to edit. */}
          {current.kind !== "check" && <Answers flow={flow} onChange={change} />}
          {startOver}
        </>
      }
    >
      <div
        className={
          (current.kind === "question" && !found) || current.kind === "check"
            ? "keel-q"
            : "keel-q keel-q--single"
        }
        data-back={move.back || undefined}
      >
        <div className="keel-q-main">
          {(current.kind === "question" || current.kind === "check") && (
            <Progress
              current={current.kind === "question" ? current.fact.step : undefined}
              answered={answered}
              total={current.kind === "check" ? list.length : Math.max(total, answered + 1)}
            />
          )}
          {screenBody}
        </div>
        {current.kind === "question" && !found && whyFact && (
          <div className="keel-q-side">
            <Why
              fact={whyFact}
              hint={whyHint}
              host={host}
              read={flow.model !== ""}
              chosen={flow.answers[whyFact.id]}
            />
            <AlreadyAnswered flow={flow} />
          </div>
        )}
        {current.kind === "check" && (
          <div className="keel-q-side">
            <Profile flow={flow} onRename={(names) => setFlow({ ...flow, ...names })} />
          </div>
        )}
      </div>
    </FlowWindow>
  );
}
