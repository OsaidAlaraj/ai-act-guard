"use client";

import type { Answers } from "@aag/engine";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { STEP_NAMES, stepStates, type StepState } from "../lib/flow";

const WIDTH = 1000;
const HEIGHT = 110;
const SPOKEN: Record<StepState, string> = {
  done: "done",
  current: "you are here",
  upcoming: "still to come",
  "not-assessed": "not assessed in this version",
};

/** A shallow arc: the same points place the SVG nodes and the labels under them. */
function point(index: number, count: number) {
  const x = ((index + 0.5) / count) * WIDTH;
  const t = x / WIDTH;
  return { x, y: 66 - 4 * 48 * t * (1 - t) };
}

export function DecisionPath({ answers }: { answers: Answers }) {
  const states = stepStates(answers);
  // MotionConfig stops movement, not line drawing.
  const still = useReducedMotion();
  const points = states.map((_, i) => point(i, states.length));
  return (
    <nav className="path" aria-label="Decision path">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
        {points.slice(1).map((to, i) => {
          const from = points[i]!;
          const next = states[i + 1]!;
          const skipped = next.state === "not-assessed" || states[i]!.state === "not-assessed";
          const lit = !skipped && (next.state === "done" || next.state === "current");
          const d = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
          return (
            <g key={next.step}>
              <m.path
                d={d}
                fill="none"
                stroke="var(--line-input)"
                strokeWidth="1"
                strokeDasharray={skipped ? "4 5" : undefined}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={still ? { duration: 0 } : { delay: i * 0.08, duration: 0.3 }}
              />
              <m.path
                d={d}
                fill="none"
                stroke="var(--action)"
                strokeWidth="2"
                initial={false}
                animate={{ pathLength: lit ? 1 : 0, opacity: lit ? 1 : 0 }}
                transition={{ duration: still ? 0 : 0.75, ease: "easeOut" }}
              />
            </g>
          );
        })}
        {states.map((s, i) => (
          <g key={s.step}>
            <circle
              cx={points[i]!.x}
              cy={points[i]!.y}
              r={s.state === "current" ? 11 : 7}
              fill="var(--bg)"
              stroke={s.state === "current" ? "var(--action)" : "var(--line-input)"}
              strokeWidth={s.state === "current" ? 2.5 : 1.5}
              strokeDasharray={s.state === "not-assessed" ? "3 3" : undefined}
            />
            {s.state === "done" && (
              <circle cx={points[i]!.x} cy={points[i]!.y} r="3" fill="var(--action)" />
            )}
          </g>
        ))}
      </svg>
      <ol>
        {states.map((s, i) => (
          <li
            key={s.step}
            aria-current={s.state === "current" ? "step" : undefined}
            className={s.state === "current" ? undefined : "later"}
            style={{
              left: `${(points[i]!.x / WIDTH) * 100}%`,
              top: `calc(${(points[i]!.y / HEIGHT) * 100}% + 16px)`,
            }}
          >
            {STEP_NAMES[s.step]}
            {s.result && <span className="result">{s.result}</span>}
            <span className="sr">: {SPOKEN[s.state]}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
