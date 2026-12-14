"use client";

import type { Answers } from "@aag/engine";
import * as m from "motion/react-m";
import { STEP_NAMES, stepStates, type StepState } from "../lib/flow";

/** Degrees between two steps on the dial. */
const TURN = 15;
const SPOKEN: Record<StepState, string> = {
  done: "done",
  current: "you are here",
  upcoming: "still to come",
  "not-assessed": "not checked in this version",
};

const SHOWN: Record<StepState, string> = {
  done: "done",
  current: "now",
  upcoming: "to come",
  "not-assessed": "not checked",
};

/** The legal test as a dial that turns to the current step. Still an ordered list underneath. */
export function DecisionPath({ answers }: { answers: Answers }) {
  const states = stepStates(answers);
  const current = states.findIndex((s) => s.state === "current");
  const move = { duration: 0.8, ease: [0.22, 1, 0.36, 1] } as const;

  return (
    <m.nav
      className="dial"
      aria-label="Decision path"
      initial={{ x: -40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={move}
    >
      <m.svg
        className="ring"
        viewBox="0 0 840 840"
        aria-hidden="true"
        initial={false}
        animate={{ rotate: -current * TURN }}
        transition={move}
      >
        <circle cx="420" cy="420" r="420" fill="none" stroke="var(--line-strong)" opacity="0.4" />
        <circle
          cx="420"
          cy="420"
          r="384"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="30"
          strokeDasharray="3 11"
          opacity="0.3"
        />
      </m.svg>
      <ol>
        {states.map((s, i) => (
          <m.li
            key={s.step}
            data-state={s.state}
            aria-current={s.state === "current" ? "step" : undefined}
            initial={false}
            animate={{ rotate: (i - current) * TURN, opacity: Math.abs(i - current) > 2 ? 0 : 1 }}
            transition={move}
          >
            <i aria-hidden="true" />
            <span className="number" aria-hidden="true">
              {String(i).padStart(2, "0")}
            </span>
            <span>
              <span className="name">{STEP_NAMES[s.step]}</span>
              {/* Every step shows a word, so state never rests on the dot's colour. */}
              <span className="state" aria-hidden={s.result ? undefined : "true"}>
                {s.result ?? SHOWN[s.state]}
              </span>
              <span className="sr">: {SPOKEN[s.state]}</span>
            </span>
          </m.li>
        ))}
      </ol>
    </m.nav>
  );
}
