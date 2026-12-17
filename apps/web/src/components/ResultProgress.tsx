import type { FullAssessmentResult, ReviewLevel } from "@aag/engine";
import type { ReactNode } from "react";

type Sent = "sending" | "sent" | "failed";

const WHO: Record<Exclude<ReviewLevel, "automatic">, string> = {
  "compliance-expert": "a compliance expert",
  lawyer: "a lawyer",
};

interface Props {
  result: FullAssessmentResult;
  /** How many answers the person confirmed. */
  answers: number;
  /** Whether the tool was read from a page. */
  fromPage: boolean;
  sent: Sent;
  onAskExpert: () => void;
}

const STATUS: Record<Sent, string> = {
  sending: "Sending this to an expert…",
  sent: "Sent to an expert, with your answers, company and tool name, page address and quoted words.",
  failed: "This could not be sent to an expert. Download the report and share it yourself.",
};

/** What has happened so far, and the one next step: a lawyer or expert looking at it. */
export function ResultProgress({ result, answers, fromPage, sent, onAskExpert }: Props) {
  const level = result.review.level;
  const count = (verdict: string) =>
    result.obligations.filter((o) => o.ruleId !== "2-scope" && o.verdict === verdict).length;
  const steps: readonly [string, string, boolean][] = [
    [
      fromPage ? "Tool read from its page" : "Tool described",
      fromPage ? "Answers suggested, with quotes" : "In your own words",
      true,
    ],
    ["You confirmed your answers", `${answers} ${answers === 1 ? "answer" : "answers"}`, true],
    [
      "Report generated",
      `${count("applies")} apply · ${count("cannot-tell")} open · PDF ready`,
      true,
    ],
    [
      level === "automatic" ? "An expert can look" : "An expert looks at it",
      level === "automatic"
        ? "Optional"
        : `Recommended: ${result.review.fired.length} ${result.review.fired.length === 1 ? "reason" : "reasons"}`,
      false,
    ],
  ];
  const needed = level !== "automatic";
  const reasons: ReactNode = needed ? (
    <details className="why">
      <summary>Why ({result.review.fired.length})</summary>
      <ul>
        {result.review.fired.map((rule) => (
          <li key={rule.ruleId}>{rule.reason}</li>
        ))}
      </ul>
    </details>
  ) : null;
  return (
    <aside className="outcome box" aria-label={needed ? "Expert review" : "Progress"}>
      <ol className="steps-done">
        {steps.map(([label, detail, done]) => (
          <li key={label} data-done={done || undefined}>
            <span className="node" aria-hidden="true" />
            <b>{label}</b>
            <span>{detail}</span>
            <span className="sr-only">{done ? " (done)" : " (next)"}</span>
          </li>
        ))}
      </ol>
      <div className="next">
        <div>
          <h2>
            {needed
              ? `Next step: have ${WHO[level]} look at it.`
              : "Want a person to look at it too?"}
          </h2>
          {reasons}
          <p className="muted" role="status">
            {needed
              ? STATUS[sent]
              : "This sends your answers, company and tool name, page address and quoted words to an expert."}
          </p>
        </div>
        <button type="button" className="primary" onClick={onAskExpert}>
          {needed ? `Talk to ${WHO[level]}` : "Talk to an expert"}
        </button>
      </div>
    </aside>
  );
}
