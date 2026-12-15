import { caseStore } from "@aag/db";
import Link from "next/link";
import { database } from "../../server/expert";

const LEVELS: Readonly<Record<string, string>> = {
  lawyer: "Lawyer",
  "compliance-expert": "Compliance expert",
};

export const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** Lawyer cases first. Each row says who it is, what is at stake and why it was sent. */
export async function Queue({ open }: { open?: string }) {
  const held = await caseStore(await database()).list();
  return (
    <nav className="queue" aria-label="Cases">
      <h2>Cases ({held.length})</h2>
      {held.length === 0 && <p className="muted">Nothing is waiting.</p>}
      <ul>
        {held.map((c) => (
          <li key={c.id}>
            <Link href={`/expert/${c.id}`} aria-current={c.id === open ? "page" : undefined}>
              <strong>
                {c.tool} · {c.company}
              </strong>
              <span>
                {LEVELS[c.level] ?? c.level} · {c.highStakes ? "High stakes" : "Not high stakes"} ·{" "}
                {c.role} · {day.format(c.createdAt)}
              </span>
              <span className="muted">{c.reasons[0]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
