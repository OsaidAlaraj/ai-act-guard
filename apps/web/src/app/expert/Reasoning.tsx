import { LEGAL_TEST_STEPS, PROVISIONS_2026_11, type FullAssessmentResult } from "@aag/engine";
import { ruleTitle, STEP_NAMES } from "../../lib/flow";
import { own, shared } from "../../lib/shared";

const VERDICTS = {
  applies: "Applies",
  "does-not-apply": "Doesn’t apply",
  "cannot-tell": "Can’t tell yet",
} as const;

/** The result worked through step by step, as an expert reads it: facts, then each finding. */
export function Reasoning({ result }: { result: FullAssessmentResult }) {
  return (
    <section className="card">
      <h2>Reasoning, step by step</h2>
      <ol>
        {LEGAL_TEST_STEPS.map((step) => {
          const facts = result.memo.facts.filter((f) => f.step === step);
          const findings = result.obligations.filter(
            (o) => o.step === step && o.verdict !== "does-not-apply",
          );
          const open = findings.filter((o) => o.verdict === "cannot-tell");
          const common = shared(open);
          return (
            <li key={step}>
              <h3>{STEP_NAMES[step]}</h3>
              {facts.map((f) => (
                <p key={f.factId}>
                  {f.question} <strong>{f.answer}</strong>
                </p>
              ))}
              {common.tail.length > 0 && (
                <p>
                  For all {open.length} open rules: {common.tail.join(" ")}
                </p>
              )}
              {findings.map((o) => (
                <div key={o.ruleId} className="finding">
                  <p>
                    <strong>
                      {VERDICTS[o.verdict]}: {ruleTitle(o.ruleId)}
                    </strong>
                    . {o.verdict === "cannot-tell" ? own(o.reason, common.tail) : o.reason}
                  </p>
                  <p className="muted small">
                    {o.citations
                      .map((c) => PROVISIONS_2026_11.find((p) => p.id === c)?.title ?? c)
                      .join("; ")}
                  </p>
                </div>
              ))}
              {!facts.length && !findings.length && (
                <p className="muted">Nothing at this step applies.</p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
