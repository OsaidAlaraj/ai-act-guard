import { expertReason, LEVEL_LABELS } from "./labels";

/** One case in a list: the tool as the title, the company under it, what marks it on the right. */
export function CaseRow({
  tool,
  company,
  level,
  highStakes,
  date,
  reason,
}: {
  tool: string;
  company: string;
  level: string;
  highStakes: boolean;
  date: string;
  reason: string;
}) {
  return (
    <>
      <span className="case-top">
        <span className="case-name">
          <strong>{tool}</strong>
          <span>{company}</span>
        </span>
        <span className="case-marks">
          {highStakes && <span className="case-chip high">High stakes</span>}
          <span className="case-chip">{LEVEL_LABELS[level] ?? level}</span>
          <span>{date}</span>
        </span>
      </span>
      <span className="muted">{expertReason(reason)}</span>
    </>
  );
}
