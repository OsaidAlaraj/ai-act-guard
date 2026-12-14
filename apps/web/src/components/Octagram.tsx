"use client";

import type { ObligationResult } from "@aag/engine";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { ruleTitle } from "../lib/flow";

const SHORT: Readonly<Record<string, string>> = {
  Art4: "Art. 4",
  "50-4a": "50(4) media",
  "50-4b": "50(4) text",
};
const short = (id: string) => SHORT[id] ?? id.replace(/^(\d+)-(.+)$/, "$1($2)");
const SPOKEN = {
  applies: "applies",
  "does-not-apply": "does not apply",
  "cannot-tell": "can’t tell yet",
} as const;

/** Point k of n on the circle, starting at the top. The box runs from -50 to 50. */
const tip = (k: number, n: number) => {
  const angle = (k / n) * 2 * Math.PI - Math.PI / 2;
  return { x: 40 * Math.cos(angle), y: 40 * Math.sin(angle) };
};

/** The tool inside an eight-pointed star, one rule per point. Each point jumps to its rule. */
export function Octagram({
  obligations,
  tool,
}: {
  obligations: readonly ObligationResult[];
  tool: string;
}) {
  const still = useReducedMotion();
  const points = Math.max(8, obligations.length);
  // Spare points are spread evenly and stay as dots.
  const spare = points - obligations.length;
  const empty = new Set(Array.from({ length: spare }, (_, k) => Math.round((k * points) / spare)));
  const used = Array.from({ length: points }, (_, k) => k).filter((k) => !empty.has(k));
  // {n/3}: join every third point in one unbroken line.
  const star = `${Array.from({ length: points }, (_, i) => {
    const { x, y } = tip((i * 3) % points, points);
    return `${i ? "L" : "M"} ${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(" ")} Z`;

  return (
    <nav className="octagram" aria-label="Rules at a glance">
      <svg viewBox="-50 -50 100 100" aria-hidden="true">
        <m.path
          d={star}
          fill="var(--accent)"
          fillOpacity="0.06"
          stroke="var(--line-strong)"
          strokeWidth="0.25"
          initial={{ pathLength: still ? 1 : 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: still ? 0 : 1.1, ease: "easeInOut" }}
        />
        {[...empty].map((k) => (
          <circle
            key={k}
            cx={tip(k, points).x}
            cy={tip(k, points).y}
            r="1.2"
            fill="var(--accent)"
          />
        ))}
      </svg>
      <p className="centre">{tool}</p>
      <ul>
        {obligations.map((o, i) => {
          const { x, y } = tip(used[i]!, points);
          return (
            <li key={o.ruleId} style={{ left: `${50 + x}%`, top: `${50 + y}%` }}>
              <m.a
                href={`#duty-${o.ruleId}`}
                data-verdict={o.verdict}
                aria-label={`${short(o.ruleId)}: ${ruleTitle(o.ruleId)}, ${SPOKEN[o.verdict]}`}
                initial={still ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.1 }}
                transition={{ delay: 0.3 + i * 0.1, type: "spring", stiffness: 260, damping: 20 }}
              >
                {short(o.ruleId)}
              </m.a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
