// Turns a customer's saved flow into a queue entry. Verdicts are worked out here again.
import { createHash } from "node:crypto";
import type { NewCase } from "@aag/db";
import { restore, view } from "../lib/flow";

const HIGH_STAKES = ["prohibited", "high-risk", "exemption"];

/** Nothing when the flow has no result, or the result does not need an expert. */
export function caseFrom(saved: string): NewCase | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result" || current.result.review.level === "automatic") return undefined;
  const { review, role, obligations } = current.result;
  const { company, tool, link, answers, order, ticked, hints, disagreed, expertRequested } = flow;
  const input = JSON.stringify({
    started: true,
    confirmed: true,
    company,
    tool,
    link,
    answers,
    order,
    // Sorted, so ticking the same uses in another order is the same case.
    ticked: [...ticked].sort(),
    hints,
    disagreed,
    expertRequested,
  });
  return {
    id: createHash("sha256").update(input).digest("hex").slice(0, 24),
    company: company.slice(0, 200),
    tool: tool.slice(0, 200),
    level: review.level,
    role,
    reasons: review.fired.map((rule) => rule.reason),
    highStakes: obligations.some(
      (o) => HIGH_STAKES.includes(o.step) && o.verdict !== "does-not-apply",
    ),
    input,
  };
}
