import type { StepVerdict } from "@aag/engine";
import Link from "next/link";
import { Figure } from "../../brightline/ui";
import { CASE_STEPS } from "./case-standing";
import { expertReason, LEVEL_LABELS } from "./labels";

const STEP_WORD = ["", "Received", "Described", "Answer started", "Answer complete", "Answered"];

/** How far an expert has come with a case, as five ticks and a word. */
export function Steps({ step }: { step: number }) {
  return (
    <span className="steps5">
      <span aria-hidden="true">
        {Array.from({ length: CASE_STEPS }, (_, i) => (
          <i key={i} data-on={i < step || undefined} data-now={i === step - 1 || undefined} />
        ))}
      </span>
      <span>
        {STEP_WORD[step]}
        <span className="sr">
          , step {step} of {CASE_STEPS}
        </span>
      </span>
    </span>
  );
}

/** One case on the desk: how many rules apply, who, why it was sent, how far it has come. */
export function DeskRow({
  id,
  tool,
  company,
  level,
  date,
  reason,
  counts,
  step,
  asks,
  changed,
}: {
  id: string;
  tool: string;
  company: string;
  level: string;
  date: string;
  reason: string;
  counts: Readonly<Record<StepVerdict, number>> | undefined;
  step: number;
  /** The address of a customer who asked for a reply. */
  asks?: string | undefined;
  /** What the customer changed since sending it. */
  changed?: string | undefined;
}) {
  return (
    <li className="crow">
      <Link href={`/expert/${id}`}>
        {counts ? (
          <Figure
            of={{
              applies: counts.applies,
              cannotTell: counts["cannot-tell"],
              doesNotApply: counts["does-not-apply"],
            }}
          />
        ) : (
          <p className="figure" />
        )}
        <span className="crow-n">
          <b>{tool}</b>
          <small>
            {company}, {date}
          </small>
        </span>
        <p>
          {(asks || changed) && (
            <span className="crow-t">
              {asks && <em>Asks for a reply: {asks}</em>}
              {changed && (
                <em>
                  {changed.includes(" · ")
                    ? `${changed.split(" · ").length} answers changed`
                    : `Changed: ${changed}`}
                </em>
              )}
            </span>
          )}
          <span>
            <b>{LEVEL_LABELS[level] ?? level}:</b> {expertReason(reason || "No reason given.")}
          </span>
        </p>
        <Steps step={step} />
      </Link>
    </li>
  );
}
