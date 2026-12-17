// Turns a customer's saved flow into a queue entry. Verdicts are worked out here again.
import { createHash } from "node:crypto";
import type { NewCase } from "@aag/db";
import { factById, restore, view } from "../lib/flow";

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

/** The random id the browser keeps for one check, so a changed answer updates the same entry. */
export function checkId(saved: string): string | undefined {
  try {
    const { check } = JSON.parse(saved) as { check?: unknown };
    return typeof check === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(check)
      ? check
      : undefined;
  } catch {
    return undefined;
  }
}

const hashed = (input: string) => createHash("sha256").update(input).digest("hex").slice(0, 24);

/** The questions answered differently in the two saved results, in the words asked. */
export function changedQuestions(before: string, after: string): string[] {
  const one = restore(before).answers;
  const two = restore(after).answers;
  return [...new Set([...Object.keys(one), ...Object.keys(two)])]
    .filter((id) => one[id] !== two[id])
    .map((id) => factById(id)?.question ?? id);
}

/** Nothing when the flow has no result. */
export function caseFrom(saved: string): NewCase | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return undefined;
  const { review, role, obligations } = current.result;
  const input = inputOf(flow);
  return {
    id: checkId(saved)?.replaceAll("-", "") ?? hashed(input),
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
