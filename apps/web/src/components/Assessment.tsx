"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  EMPTY_FLOW,
  answer,
  editFrom,
  estimateRemaining,
  finishReading,
  hintFor,
  restore,
  stepStates,
  view,
  type Flow,
} from "../lib/flow";
import { Entry } from "./Entry";

const features = () => import("./motion-features").then((module) => module.default);

// Nothing past the entry card is needed for the first paint.
const loadPath = () => import("./DecisionPath").then((module) => module.DecisionPath);
const loadCard = () => import("./PersonaCard").then((module) => module.PersonaCard);
const loadQuestion = () => import("./Question").then((module) => module.Question);
const loadReading = () => import("./Reading").then((module) => module.Reading);
const loadCheck = () => import("./CheckPanel").then((module) => module.CheckPanel);
const loadResult = () => import("./Result").then((module) => module.Result);
const DecisionPath = dynamic(loadPath);
const PersonaCard = dynamic(loadCard);
const Question = dynamic(loadQuestion);
const Result = dynamic(loadResult);
const CheckPanel = dynamic(loadCheck);
const Reading = dynamic(loadReading, {
  loading: () => (
    <p className="card" role="status">
      Reading…
    </p>
  ),
});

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
      void Promise.all([
        loadPath(),
        loadCard(),
        loadQuestion(),
        loadReading(),
        loadCheck(),
        loadResult(),
      ]);
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // Read the page once per start. Skipping or starting over aborts the request.
  const { reading, link, description } = flow;
  // The file itself is never saved with the answers.
  const attached = useRef<File | undefined>(undefined);
  useEffect(() => {
    if (!reading) return;
    const abort = new AbortController();
    void encode(attached.current)
      .then((file) =>
        fetch("/api/read-page", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ url: link, description, file }),
          signal: abort.signal,
        }),
      )
      .then((response) => response.json())
      .catch(() => undefined)
      .then((reply) => {
        if (!abort.signal.aborted) setFlow((now) => finishReading(now, reply));
      });
    return () => abort.abort();
  }, [reading, link, description]);

  const current = view(flow);

  // Every new screen starts at its top: a button at the bottom must not leave the next heading
  // above the window.
  const screen = current.kind === "question" ? current.fact.id : current.kind;
  const shown = useRef<string | null>(null);
  useEffect(() => {
    if (!loaded) return;
    if (shown.current !== null && shown.current !== screen) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    }
    shown.current = screen;
  }, [screen, loaded]);
  const last = flow.order.at(-1);
  const back = last ? () => setFlow(editFrom(flow, last)) : undefined;

  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        {current.kind === "entry" ? (
          <Entry
            ready={loaded}
            returned={returned}
            onStart={({ file, ...values }) => {
              attached.current = file;
              setFlow({
                ...EMPTY_FLOW,
                ...values,
                started: true,
                reading: !!(values.link || values.description || file),
              });
            }}
          />
        ) : (
          <>
            <div className="top">
              <PersonaCard key={screen} flow={flow} />
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setReturned(true);
                  setFlow(EMPTY_FLOW);
                }}
              >
                Start over
              </button>
            </div>
            <div className="flow">
              <DecisionPath answers={flow.answers} />
              <div className={current.kind === "question" ? "stage deck" : "stage"}>
                <AnimatePresence mode="popLayout">
                  {current.kind === "question" && (
                    <Question
                      key={current.fact.id}
                      fact={current.fact}
                      hint={hintFor(flow, current.fact.id)}
                      note={flow.order.length === 0 ? flow.note : ""}
                      number={flow.order.length + 1}
                      steps={stepStates(flow.answers)}
                      remaining={estimateRemaining(flow.answers)}
                      onAnswer={(value) => setFlow(answer(flow, current.fact.id, value))}
                      onBack={back}
                    />
                  )}
                </AnimatePresence>
                {current.kind === "reading" && (
                  <Reading
                    host={
                      URL.canParse(flow.link) ? new URL(flow.link).hostname : flow.link || undefined
                    }
                    onSkip={() => setFlow({ ...flow, reading: false })}
                  />
                )}
                {current.kind === "check" && (
                  <CheckPanel
                    flow={flow}
                    onChange={(id) => setFlow(editFrom(flow, id))}
                    onConfirm={() => setFlow({ ...flow, confirmed: true })}
                  />
                )}
                {current.kind === "result" && (
                  <Result
                    flow={flow}
                    result={current.result}
                    onChange={(id) => setFlow(editFrom(flow, id))}
                    onAskExpert={() => setFlow({ ...flow, expertRequested: true })}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
