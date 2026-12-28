import { logStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database } from "../../../../server/expert";
import { LEVEL_LABELS } from "../../labels";
import { byDay, filterLog, LEVEL_FILTERS, PERIODS } from "../../log-data";

export const metadata = { title: "Assessment log" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const ROLES = {
  all: "Any role",
  provider: "Provider",
  deployer: "Deployer",
  both: "Both",
  unknown: "Unclear",
} as const;

const pick = <T extends object>(table: T, given: string | undefined, fallback: keyof T) =>
  given && Object.hasOwn(table, given) ? given : String(fallback);

const href = (f: Record<"period" | "level" | "role", string>) => {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(f)) if (value !== "all") query.set(key, value);
  return `/expert/log${query.size ? `?${query}` : ""}`;
};

/** One filter as a small menu: it shows what is chosen, and closes once something else is. */
function Filter({
  label,
  options,
  chosen,
  to,
}: {
  label: string;
  options: Record<string, string>;
  chosen: string;
  to: (key: string) => string;
}) {
  return (
    <details className="menu-drop" name="log-menu" key={chosen}>
      <summary aria-label={`${label}: ${options[chosen]}`}>{options[chosen]}</summary>
      <nav aria-label={label}>
        {Object.entries(options).map(([key, text]) => (
          <Link key={key} href={to(key)} aria-current={key === chosen ? "page" : undefined}>
            {text}
          </Link>
        ))}
      </nav>
    </details>
  );
}

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; level?: string; role?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const given = await searchParams;
  const filter = {
    period: pick(PERIODS, given.period, "all"),
    level: pick(LEVEL_FILTERS, given.level, "all"),
    role: pick(ROLES, given.role, "all"),
  };
  const all = await logStore(await database()).list();
  const rows = filterLog(all, filter);
  const week = filterLog(all, { period: "7d" });
  const today = filterLog(all, { period: "today" });
  const sentToExpert = all.filter((r) => r.level !== "automatic");
  const days = byDay(all, 14);
  const most = Math.max(1, ...days.map((d) => d.count));
  const link = (change: Partial<typeof filter>) => href({ ...filter, ...change });
  const exportHref = (format: "csv" | "json") =>
    `/expert/log/export?${new URLSearchParams({ format, ...filter })}`;

  return (
    <div className="expert">
      <h1>Assessment log</h1>
      <p className="muted">
        Every assessment a visitor finished, whether or not it went to an expert. The same result
        shown again counts once and raises “seen”.
      </p>

      <ul className="tiles" aria-label="Summary">
        <li>
          <Link href={link({ period: "all" })}>
            <strong>{all.length}</strong>
            <span>Assessments in total</span>
          </Link>
        </li>
        <li>
          <Link href={link({ period: "today" })}>
            <strong>{today.length}</strong>
            <span>Today</span>
          </Link>
        </li>
        <li>
          <Link href={link({ period: "7d" })}>
            <strong>{week.length}</strong>
            <span>Last 7 days</span>
          </Link>
        </li>
        <li>
          <Link href={link({ level: "expert" })}>
            <strong>{sentToExpert.length}</strong>
            <span>Expert check recommended</span>
          </Link>
        </li>
      </ul>

      <details className="card">
        <summary className="plain">
          <h2>Last 14 days</h2>
        </summary>
        <table className="bars">
          <caption className="sr-only">Assessments per day, newest first</caption>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <th scope="row">{d.day}</th>
                <td>
                  <span
                    className={d.count ? "bar" : "bar zero"}
                    style={{ width: `${(d.count / most) * 100}%` }}
                  />
                </td>
                <td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <div className="menu-drops">
        <Filter
          label="Period"
          options={PERIODS}
          chosen={filter.period}
          to={(period) => link({ period })}
        />
        <Filter
          label="Result"
          options={LEVEL_FILTERS}
          chosen={filter.level}
          to={(level) => link({ level })}
        />
        <Filter label="Role" options={ROLES} chosen={filter.role} to={(role) => link({ role })} />
        <details className="menu-drop end" name="log-menu">
          <summary>Download {rows.length}</summary>
          <div>
            <a href={exportHref("csv")} download>
              Spreadsheet (CSV)
            </a>
            <a href={exportHref("json")} download>
              Full data (JSON)
            </a>
          </div>
        </details>
      </div>

      {rows.length === 0 ? (
        <p className="empty">No assessments match. Try another filter.</p>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Assessments table">
          <table className="data stack">
            <caption className="sr-only">Assessments, {rows.length} shown</caption>
            <thead>
              <tr>
                <th scope="col">Finished</th>
                <th scope="col">Tool and company</th>
                <th scope="col">Role</th>
                <th scope="col">Result</th>
                <th scope="col">Applies / open / not</th>
                <th scope="col" className="num">
                  Seen
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td data-label="Finished" className="nowrap">
                    {time.format(r.createdAt)}
                  </td>
                  <th scope="row">
                    <Link href={`/expert/log/${r.id}`}>
                      {r.tool} · {r.company}
                    </Link>
                    {r.link && <span className="muted">{r.link}</span>}
                  </th>
                  <td data-label="Role" className="cap">
                    {r.role}
                  </td>
                  <td data-label="Result">
                    {r.level === "automatic"
                      ? "No expert needed"
                      : `Sent: ${LEVEL_LABELS[r.level] ?? r.level}`}
                  </td>
                  <td data-label="Applies / open / not" className="nowrap">
                    {r.applies} / {r.cannotTell} / {r.doesNotApply}
                  </td>
                  <td data-label="Seen" className="num">
                    {r.seen}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted small">Times are UTC. The log keeps up to 5,000 assessments.</p>
    </div>
  );
}
