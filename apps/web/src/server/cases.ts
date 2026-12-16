// Turns a customer's saved flow into a queue entry. Verdicts are worked out here again.
import { createHash } from "node:crypto";
import type { NewCase } from "@aag/db";
import { restore, view } from "../lib/flow";

export const HIGH_STAKES = ["prohibited", "high-risk", "exemption"];

/** What a result is worked out from, in one fixed form, so the same result hashes the same. */
export function inputOf(flow: ReturnType<typeof restore>): string {
  const { company, tool, link, answers, order, ticked, hints, disagreed, expertRequested } = flow;
  return JSON.stringify({
    started: true,
    confirmed: true,
    company,
    tool,
    link,
    answers,
    order,
    // Sorted, so ticking the same uses in another order is the same result.
    ticked: [...ticked].sort(),
    hints,
    disagreed,
    expertRequested,
  });
}

/** Nothing when the flow has no result, or the result does not need an expert. */
export function caseFrom(saved: string): NewCase | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result" || current.result.review.level === "automatic") return undefined;
  const { review, role, obligations } = current.result;
  const input = inputOf(flow);
  return {
    id: createHash("sha256").update(input).digest("hex").slice(0, 24),
    company: flow.company.slice(0, 200),
    tool: flow.tool.slice(0, 200),
    level: review.level,
    role,
    reasons: review.fired.map((rule) => rule.reason),
    highStakes: obligations.some(
      (o) => HIGH_STAKES.includes(o.step) && o.verdict !== "does-not-apply",
    ),
    input,
  };
}
