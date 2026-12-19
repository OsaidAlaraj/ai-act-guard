import type { StepVerdict } from "@aag/engine";
import Link from "next/link";
import { VerdictMark } from "../../components/keel/VerdictDisc";
import { VERDICT_WORD } from "../../components/keel/verdict";
import { buttonClass } from "../../components/keel/Button";
import { AvatarStack } from "./Avatar";
import { CASE_STEPS } from "./case-standing";
import { expertReason, LEVEL_LABELS } from "./labels";

/** What a verdict means for the person who reads the desk, in words. */
function meaning(counts: Readonly<Record<StepVerdict, number>> | undefined, reason: string) {
  if (!counts) return expertReason(reason);
  const open = counts["cannot-tell"];
  if (open > 0) return `${open} ${open === 1 ? "rule needs" : "rules need"} your judgment`;
  const applies = counts.applies;
  if (applies > 0) return `${applies} ${applies === 1 ? "rule applies" : "rules apply"}`;
  return "No rule applies";
}

/** One case on the desk: disc and verdict word, who, how far it has come, who worked on it. */
export function DeskRow({
  id,
  tool,
  company,
  role,
  level,
  highStakes,
  date,
  reason,
  verdict,
  counts,
  step,
  people,
  note,
}: {
  id: string;
  tool: string;
  company: string;
  role: string;
  level: string;
  highStakes: boolean;
  date: string;
  reason: string;
  verdict: StepVerdict | undefined;
  counts: Readonly<Record<StepVerdict, number>> | undefined;
  step: number;
  people: readonly string[];
  /** A line the customer left or a change they made: shown under the meaning. */
  note?: string | undefined;
}) {
  return (
    <li className="desk-row">
      <span className="desk-row-disc">
        {verdict ? <VerdictMark verdict={verdict} /> : <span className="desk-row-nodisc" />}
      </span>
      <Link className="desk-row-title" href={`/expert/${id}`}>
        <b>{tool}</b>
        <small>{company}</small>
      </Link>
      <span className="desk-row-meta">
        {[role.charAt(0).toUpperCase() + role.slice(1), LEVEL_LABELS[level] ?? level, date].join(
          " · ",
        )}
        {highStakes && <strong className="desk-high"> · High stakes</strong>}
      </span>
      <span className="desk-row-verdict">
        {verdict ? <b>{VERDICT_WORD[verdict]}</b> : <b>Not shown</b>}
        <small>{meaning(counts, reason)}</small>
        {note && <small>{note}</small>}
      </span>
      <span className="desk-row-step">
        <span className="desk-steps" role="img" aria-label={`Step ${step} of ${CASE_STEPS}`}>
          {Array.from({ length: CASE_STEPS }, (_, i) => (
            <i key={i} data-on={i < step || undefined} />
          ))}
        </span>
        <small>
          Step {step} of {CASE_STEPS}
        </small>
      </span>
      <span className="desk-row-go">
        <AvatarStack emails={people} />
        <Link className={buttonClass("secondary")} href={`/expert/${id}`}>
          Open case
          <span className="sr-only"> {tool}</span>
        </Link>
      </span>
    </li>
  );
}
