import type { FullAssessmentResult, ReviewLevel } from "@aag/engine";
import { useState, type FormEvent, type ReactNode } from "react";
import { Logo } from "./Logo";

type Sent = "sending" | "sent" | "failed";

const WHO: Record<Exclude<ReviewLevel, "automatic">, string> = {
  "compliance-expert": "an AI Act expert",
  lawyer: "a lawyer",
};

interface Props {
  result: FullAssessmentResult;
  /** How many answers the person confirmed. */
  answers: number;
  /** Whether the tool was read from a page. */
  fromPage: boolean;
}

interface AskProps {
  result: FullAssessmentResult;
  /** "idle" until the person sends the case. */
  sent: "idle" | Sent;
  onSend: () => void;
  onAskExpert: (email: string) => Promise<boolean>;
}

/** Sends the case with an email address, once. No reply time is promised. */
function AskForm({ label, onAsk }: { label: string; onAsk: AskProps["onAskExpert"] }) {
  const [state, setState] = useState<"idle" | Sent>("idle");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    const email = String(new FormData(event.currentTarget).get("email"));
    void onAsk(email).then((ok) => setState(ok ? "sent" : "failed"));
  }
  if (state === "sent") {
    return (
      <div className="sent-done" role="status">
        <Logo large />
        <h3>Your case is on an expert’s desk.</h3>
        <p>They can see your answers and your email. You don’t need to send it again.</p>
      </div>
    );
  }
  return (
    <form className="ask" onSubmit={submit}>
      <label htmlFor="ask-email">Your email</label>
      <input
        id="ask-email"
        name="email"
        type="email"
        required
        maxLength={200}
        autoComplete="email"
      />
      <p className="muted">
        This sends your email, answers, company and tool name, page address and quoted words to an
        expert, and they are stored. Talking to an expert or a lawyer is paid. You get the price
        first, and nothing is charged until you agree.
      </p>
      <button type="submit" className="primary" disabled={state === "sending"}>
        {label}
      </button>
      <p className="muted" role="status">
        {state === "failed" &&
          "This could not be sent. Check the address and try again, or download the report."}
      </p>
    </form>
  );
}

const SEEN = "your answers, company and tool name, page address and quoted words";

const STATUS: Record<"idle" | Sent, string> = {
  idle: `Nothing has been sent to an expert. If you send it, they see ${SEEN}, and later changes to your answers. Sending it does not ask anyone to contact you.`,
  sending: "Sending this to an expert…",
  sent: `Sent to an expert to check. They see ${SEEN}. Nobody contacts you unless you ask.`,
  failed: "This could not be sent to an expert. Try again, or download the report.",
};

/** What has happened so far. */
export function ResultProgress({ result, answers, fromPage }: Props) {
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
      level === "automatic" ? "An expert can look" : "An expert should look",
      level === "automatic"
        ? "Optional"
        : `Recommended: ${result.review.fired.length} ${result.review.fired.length === 1 ? "reason" : "reasons"}`,
      false,
    ],
  ];
  return (
    <aside className="outcome box" aria-label="Progress">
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
    </aside>
  );
}

/** The one next step: a lawyer or expert looking at it. */
export function ExpertAsk({ result, sent, onSend, onAskExpert }: AskProps) {
  const level = result.review.level;
  const needed = level !== "automatic";
  const reasons: ReactNode = needed ? (
    <details className="why">
      <summary>Why we recommend it ({result.review.fired.length})</summary>
      <ul>
        {result.review.fired.map((rule) => (
          <li key={rule.ruleId}>{rule.reason}</li>
        ))}
      </ul>
    </details>
  ) : null;
  return (
    <aside className="box callout" aria-label={needed ? "Expert review" : "A person can look"}>
      <header>
        <Logo />
        <div>
          <p className="muted">{needed ? "Next step" : "Optional"}</p>
          <h2>{needed ? `Have ${WHO[level]} look at it.` : "Want a person to look at it too?"}</h2>
        </div>
      </header>
      {needed && (
        <p className="callout-status" role="status" data-state={sent}>
          {STATUS[sent]}
        </p>
      )}
      {needed && (sent === "idle" || sent === "failed") && (
        <button type="button" className="secondary callout-send" onClick={onSend}>
          Send it to be checked
        </button>
      )}
      {reasons}
      <div className="callout-more">
        <AskForm
          label={needed ? `Talk to ${WHO[level]}` : "Talk to an expert"}
          onAsk={onAskExpert}
        />
      </div>
    </aside>
  );
}
