"use client";

import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import {
  EMPTY_FLOW,
  answer,
  editFrom,
  estimateRemaining,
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
const loadCheck = () => import("./CheckPanel").then((module) => module.CheckPanel);
const loadResult = () => import("./Result").then((module) => module.Result);
const DecisionPath = dynamic(loadPath);
const PersonaCard = dynamic(loadCard);
const Question = dynamic(loadQuestion);
const Result = dynamic(loadResult);
const CheckPanel = dynamic(loadCheck);

// Kept in this tab only, so a reload does not lose the answers.
const KEY = "aag-flow";

export function Assessment() {
  const [flow, setFlow] = useState<Flow>(EMPTY_FLOW);
  const [loaded, setLoaded] = useState(false);
  const [returned, setReturned] = useState(false);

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
      void Promise.all([loadPath(), loadCard(), loadQuestion(), loadCheck(), loadResult()]);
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
          <Entry
            returned={returned}
            onStart={(values) => setFlow({ ...EMPTY_FLOW, ...values, started: true })}
          />
        ) : (
          <>
            <div className="top">
              <PersonaCard flow={flow} />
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
                      number={flow.order.length + 1}
                      steps={stepStates(flow.answers)}
                      remaining={estimateRemaining(flow.answers)}
                      onAnswer={(value) => setFlow(answer(flow, current.fact.id, value))}
                      onBack={back}
                    />
                  )}
                </AnimatePresence>
                {current.kind === "check" && (
                  <CheckPanel
                    flow={flow}
                    onChange={(id) => setFlow(editFrom(flow, id))}
                    onConfirm={() => setFlow({ ...flow, confirmed: true })}
                  />
                )}
                {current.kind === "result" && <Result result={current.result} tool={flow.tool} />}
              </div>
            </div>
          </>
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
