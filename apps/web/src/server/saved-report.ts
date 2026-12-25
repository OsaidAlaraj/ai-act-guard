// Turns a finished result into a saved report. Verdicts are worked out here again from the answers.
import { createHash } from "node:crypto";
import type { NewSavedReport } from "@aag/db";
import { LEGAL_CONTENT_VERSION, snapshotOf, type FullRuleId } from "@aag/engine";
import { countedRules } from "../components/report/model";
import { restore, ruleTitle, view } from "../lib/flow";
import { checkId, inputOf } from "./cases";

/** Nothing when the saved flow has no finished result. */
export function savedReportFrom(saved: string): NewSavedReport | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return undefined;
  // The same rules the report counts: whether the Act covers the tool is not one more rule.
  // Text the database cannot hold is a refusal, not an error later.
  if (/\u0000/.test(flow.tool + flow.company)) return undefined;
  const obligations = countedRules(current.result);
  const input = inputOf(flow);
  const count = (verdict: string) => obligations.filter((o) => o.verdict === verdict).length;
  return {
    id:
      checkId(saved)?.replaceAll("-", "") ??
      createHash("sha256").update(input).digest("hex").slice(0, 24),
    company: flow.company.slice(0, 200),
    tool: flow.tool.slice(0, 200),
    applies: count("applies"),
    cannotTell: count("cannot-tell"),
    doesNotApply: count("does-not-apply"),
    knowledgeVersion: LEGAL_CONTENT_VERSION,
    // What these verdicts rest on, so a later change to the content can be named.
    ruleSnapshot: JSON.stringify(
      snapshotOf(current.result.obligations, undefined, LEGAL_CONTENT_VERSION, (id) =>
        ruleTitle(id as FullRuleId),
      ),
    ),
    // The same form the browser keeps, so opening it again shows the same result.
    // With the check's id, so opening it again continues the same case and the same row.
    input: JSON.stringify({
      ...flow,
      started: true,
      confirmed: true,
      reading: false,
      check: checkId(saved),
    }),
  };
}
