import { caseStore } from "@aag/db";
import Link from "next/link";
import { database } from "../../server/expert";
import { QueuePanel } from "./QueuePanel";
import { expertReason, LEVEL_LABELS } from "./labels";

export const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
export const moment = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/** Lawyer cases first. Each row says who it is, what is at stake and why it was sent. */
export async function Queue({ open }: { open?: string }) {
  const held = await caseStore(await database()).list();
  return (
    <QueuePanel count={held.length}>
      {held.length === 0 && <p className="hint">Nothing is waiting.</p>}
      <ul>
        {held.map((c) => (
          <li key={c.id}>
            <Link href={`/expert/${c.id}`} aria-current={c.id === open ? "page" : undefined}>
              <b>{c.tool}</b>
              <small>
                {c.company} · {c.role} · {day.format(c.createdAt)}
              </small>
              <small>
                {LEVEL_LABELS[c.level] ?? c.level}
                {c.highStakes ? ", high stakes" : ""}: {expertReason(c.reasons[0] ?? "")}
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </QueuePanel>
  );
}
