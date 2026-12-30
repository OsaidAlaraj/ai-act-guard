// The parts the expert pages share. Nothing here needs the browser, so server pages use them as they are.
import type { StepVerdict } from "@aag/engine";
import Link from "next/link";
import type { ReactNode } from "react";
import { Figure } from "../../brightline/ui";
import { CASE_STEPS } from "./case-standing";
import { expertReason, LEVEL_LABELS } from "./labels";

/** The heading of a page: one big title, a line under it, actions on the right. */
export function Top({
  title,
  lead,
  side,
}: {
  title: ReactNode;
  lead?: ReactNode;
  side?: ReactNode;
}) {
  return (
    <div className="top">
      <div>
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {side && <div className="top-side">{side}</div>}
    </div>
  );
}

const STEP_WORD = ["", "Received", "Described", "Answer started", "Answer complete", "Answered"];

/** How far an expert has come with a case, as five short bars and a word. */
export function Steps({ n }: { n: number }) {
  return (
    <span className="steps5">
      <span aria-hidden="true">
        {Array.from({ length: CASE_STEPS }, (_, i) => (
          <i key={i} data-on={i < n || undefined} data-now={i === n - 1 || undefined} />
        ))}
      </span>
      <span>
        {STEP_WORD[n]}
        <span className="sr">
          , step {n} of {CASE_STEPS}
        </span>
      </span>
    </span>
  );
}

export type Counts = Readonly<Record<StepVerdict, number>>;
/** The counts as the shared figure wants them. Without counts the rules could not be read, so it says none apply. */
export const figureOf = (counts: Counts | undefined) => ({
  applies: counts?.applies ?? 0,
  cannotTell: counts?.["cannot-tell"] ?? 0,
  doesNotApply: counts?.["does-not-apply"] ?? 0,
});

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** One case in a list: how many rules apply, who, why it was sent, how far it has come. */
export function CaseRow({
  id,
  tool,
  company,
  level,
  highStakes,
  at,
  reason,
  counts,
  step,
  contact,
  changed,
}: {
  id: string;
  tool: string;
  company: string;
  level: string;
  highStakes: boolean;
  at: Date;
  reason: string;
  counts: Counts | undefined;
  step: number;
  contact?: string | undefined;
  changed?: string | undefined;
}) {
  const marks = [
    highStakes && "High stakes",
    contact && "Asks for an expert",
    changed && "Answers changed",
  ].filter(Boolean);
  return (
    <li className="crow">
      <Link href={`/expert/${id}`}>
        <Figure of={figureOf(counts)} />
        <span className="crow-n">
          <b>{tool}</b>
          <small>
            {company}, {day.format(at)}
          </small>
        </span>
        <p>
          {marks.length > 0 && (
            <span className="crow-t">
              {marks.map((m) => (
                <em key={String(m)}>{m}</em>
              ))}
            </span>
          )}
          <span>
            <b>{LEVEL_LABELS[level] ?? level}:</b> {expertReason(reason || "No reason given.")}
          </span>
        </p>
        <Steps n={step} />
      </Link>
    </li>
  );
}

/** A choice between a few views of a list, as links: it lives in the address and works without scripts. */
export function Views({
  label,
  items,
}: {
  label: string;
  items: readonly { href: string; text: string; on: boolean; count?: number }[];
}) {
  return (
    <nav className="seg-links" aria-label={label}>
      {items.map((i) => (
        <Link key={i.text} href={i.href} aria-current={i.on ? "page" : undefined}>
          {i.text}
          {i.count !== undefined && <small>{i.count}</small>}
        </Link>
      ))}
    </nav>
  );
}
