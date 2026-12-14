"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  EMPTY_FLOW,
  answer,
  editFrom,
  estimateRemaining,
  factById,
  restore,
  view,
  type Flow,
} from "../lib/flow";
import { Entry } from "./Entry";

const features = () => import("./motion-features").then((module) => module.default);

// Nothing past the entry card is needed for the first paint.
const loadPath = () => import("./DecisionPath").then((module) => module.DecisionPath);
const loadCard = () => import("./PersonaCard").then((module) => module.PersonaCard);
const loadQuestion = () => import("./Question").then((module) => module.Question);
const loadResult = () => import("./Result").then((module) => module.Result);
const DecisionPath = dynamic(loadPath);
const PersonaCard = dynamic(loadCard);
const Question = dynamic(loadQuestion);
const Result = dynamic(loadResult);

// Kept in this tab only, so a reload does not lose the answers.
const KEY = "aag-flow";

export function Assessment() {
  const [flow, setFlow] = useState<Flow>(EMPTY_FLOW);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFlow(restore(sessionStorage.getItem(KEY)));
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) sessionStorage.setItem(KEY, JSON.stringify(flow));
  }, [flow, loaded]);

  // Fetch the flow screens once the browser is idle, so Start stays instant.
  useEffect(() => {
    const id = window.setTimeout(() => {
      void Promise.all([loadPath(), loadCard(), loadQuestion(), loadResult()]);
    }, 1500);
    return () => window.clearTimeout(id);
  }, []);

  const current = view(flow);
  const last = flow.order.at(-1);
  const back = last ? () => setFlow(editFrom(flow, last)) : undefined;

  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">
        {current.kind === "entry" ? (
          <Entry onStart={(values) => setFlow({ ...EMPTY_FLOW, ...values, started: true })} />
        ) : (
          <>
            <DecisionPath answers={flow.answers} />
            <p className="note">Dashed steps are not assessed in this version.</p>
            <div className="flow" style={{ marginTop: 24 }}>
              <div style={{ position: "relative" }}>
                <AnimatePresence mode="popLayout">
                  {current.kind === "question" && (
                    <Question
                      key={current.fact.id}
                      fact={current.fact}
                      remaining={estimateRemaining(flow.answers)}
                      onAnswer={(value) => setFlow(answer(flow, current.fact.id, value))}
                      onBack={back}
                    />
                  )}
                </AnimatePresence>
                {current.kind === "check" && (
                  <section className="card arrives">
                    <h1>Check your details</h1>
                    <p className="muted">
                      These answers shape the result. Changing one asks the later questions again.
                    </p>
                    <ul className="facts">
                      {flow.order.map((id) => {
                        const fact = factById(id)!;
                        return (
                          <li key={id} className="row">
                            <div style={{ flex: 1 }}>
                              <span>{fact.question}</span>
                              {fact.options.find((o) => o.value === flow.answers[id])?.label}
                            </div>
                            <button
                              type="button"
                              className="quiet"
                              aria-label={`Change: ${fact.question}`}
                              onClick={() => setFlow(editFrom(flow, id))}
                            >
                              Change
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <button
                      type="button"
                      className="primary"
                      style={{ marginTop: 16 }}
                      onClick={() => setFlow({ ...flow, confirmed: true })}
                    >
                      Looks right, show my result
                    </button>
                  </section>
                )}
                {current.kind === "result" && <Result result={current.result} />}
              </div>
              <div>
                <PersonaCard flow={flow} />
                <p style={{ marginTop: 12 }}>
                  <button type="button" className="quiet" onClick={() => setFlow(EMPTY_FLOW)}>
                    Start over
                  </button>
                </p>
              </div>
            </div>
          </>
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
