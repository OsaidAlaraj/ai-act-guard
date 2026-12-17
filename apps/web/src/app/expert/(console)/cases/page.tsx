import { caseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database } from "../../../../server/expert";
import { inState } from "../../case-state";
import { expertReason, LEVEL_LABELS } from "../../labels";
import { day } from "../../Queue";

export const metadata = { title: "Cases" };

const SHOW = { all: "All", waiting: "Waiting", answered: "Answered" } as const;
type Show = keyof typeof SHOW;
const LEVELS = {
  all: "Any level",
  lawyer: "Lawyer",
  "compliance-expert": "Compliance expert",
} as const;

const href = (show: string, level: string) => {
  const query = new URLSearchParams();
  if (show !== "all") query.set("show", show);
  if (level !== "all") query.set("level", level);
  return `/expert/cases${query.size ? `?${query}` : ""}`;
};

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; level?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const given = await searchParams;
  const show: Show = given.show && Object.hasOwn(SHOW, given.show) ? (given.show as Show) : "all";
  const level = given.level && Object.hasOwn(LEVELS, given.level) ? given.level : "all";
  const all = await inState(caseStore(await database()));
  const rows = all.filter(
    (c) =>
      (show === "all" || (show === "waiting") === !c.done) &&
      (level === "all" || c.level === level),
  );

  return (
    <div className="expert">
      <h1>Cases</h1>
      <p className="muted">Results sent to an expert. Lawyer cases come first, then the newest.</p>
      <div className="filters">
        <nav aria-label="Show">
          {(Object.keys(SHOW) as Show[]).map((key) => (
            <Link
              key={key}
              href={href(key, level)}
              aria-current={key === show ? "page" : undefined}
            >
              {SHOW[key]}
            </Link>
          ))}
        </nav>
        <nav aria-label="Review level">
          {Object.entries(LEVELS).map(([key, label]) => (
            <Link
              key={key}
              href={href(show, key)}
              aria-current={key === level ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      {rows.length === 0 ? (
        <p className="empty">No cases match. Try another filter.</p>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Cases table">
          <table className="data stack">
            <caption className="sr-only">Cases, {rows.length} shown</caption>
            <thead>
              <tr>
                <th scope="col">Tool and company</th>
                <th scope="col">Review</th>
                <th scope="col">Role</th>
                <th scope="col">Stakes</th>
                <th scope="col">Sent</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <th scope="row">
                    <Link href={`/expert/${c.id}`}>
                      {c.tool} · {c.company}
                    </Link>
                    <span className="muted">{expertReason(c.reasons[0] ?? "")}</span>
                    {c.contact && <span className="muted">Asks for a reply: {c.contact}</span>}
                    {c.changed && (
                      // Many changed answers would fill the screen; the case itself lists them.
                      <span className="muted" title={c.changed}>
                        {c.changed.includes(" · ")
                          ? `${c.changed.split(" · ").length} answers changed`
                          : `Changed: ${c.changed}`}
                      </span>
                    )}
                  </th>
                  <td data-label="Review">{LEVEL_LABELS[c.level] ?? c.level}</td>
                  <td data-label="Role" className="cap">
                    {c.role}
                  </td>
                  <td data-label="Stakes">{c.highStakes ? "High" : "Normal"}</td>
                  <td data-label="Sent" className="nowrap">
                    {day.format(c.createdAt)}
                  </td>
                  <td data-label="Status">
                    {!c.done && c.parts === 0 ? (
                      <span className="status wait">
                        <span className="dot" aria-hidden="true" />
                        Waiting
                      </span>
                    ) : (
                      <span className={c.done ? "status done" : "status wait"}>
                        <span className="dot" aria-hidden="true" />
                        {c.done ? "Answered" : "In progress"}
                        <span className="muted" title={c.lastAnswerBy ?? undefined}>
                          {c.parts > 0 && `${c.parts} ${c.parts === 1 ? "part" : "parts"} · `}
                          by {c.lastAnswerBy?.split("@")[0]}
                        </span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
