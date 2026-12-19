import { caseStore } from "@aag/db";
import Link from "next/link";
import { database } from "../../server/expert";
import { CaseRow } from "./CaseRow";
import { QueuePanel } from "./QueuePanel";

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
      {held.length === 0 && <p className="muted">Nothing is waiting.</p>}
      <ul>
        {held.map((c) => (
          <li key={c.id}>
            <Link href={`/expert/${c.id}`} aria-current={c.id === open ? "page" : undefined}>
              <CaseRow
                tool={c.tool}
                company={`${c.company} · ${c.role}`}
                level={c.level}
                highStakes={c.highStakes}
                date={day.format(c.createdAt)}
                reason={c.reasons[0] ?? ""}
              />
            </Link>
          </li>
        ))}
      </ul>
    </QueuePanel>
  );
}
