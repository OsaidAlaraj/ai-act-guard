// Turns a finished result into a log row. Verdicts are worked out here again from the answers.
import { createHash } from "node:crypto";
import type { NewAssessment } from "@aag/db";
import { countedRules } from "../components/report/model";
import { restore, view } from "../lib/flow";
import { checkId, HIGH_STAKES, inputOf } from "./cases";

/** Nothing when the saved flow has no finished result. */
export function assessmentFrom(saved: string): NewAssessment | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return undefined;
  const { review, role, obligations } = current.result;
  const input = inputOf(flow);
  // The same rules the customer's report counts.
  const rules = countedRules(current.result);
  const count = (verdict: string) => rules.filter((o) => o.verdict === verdict).length;
  return {
    id:
      checkId(saved)?.replaceAll("-", "") ??
      createHash("sha256").update(input).digest("hex").slice(0, 24),
    company: flow.company.slice(0, 200),
    tool: flow.tool.slice(0, 200),
    link: flow.link.slice(0, 500),
    role,
    level: review.level,
    highStakes: obligations.some(
      (o) => HIGH_STAKES.includes(o.step) && o.verdict !== "does-not-apply",
    ),
    applies: count("applies"),
    cannotTell: count("cannot-tell"),
    doesNotApply: count("does-not-apply"),
    reasons: review.fired.map((rule) => rule.reason),
    input,
  };
}
