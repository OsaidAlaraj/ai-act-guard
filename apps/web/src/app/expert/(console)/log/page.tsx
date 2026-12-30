import { logStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty, Figure } from "../../../../brightline/ui";
import { many } from "../../../../brightline/words";
import { currentExpert, database } from "../../../../server/expert";
import { Top, Views } from "../../desk-parts";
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
  const days = byDay(all, 14).reverse();
  const most = Math.max(1, ...days.map((d) => d.count));
  const link = (change: Partial<typeof filter>) => href({ ...filter, ...change });
  const exportHref = (format: "csv" | "json") =>
    `/expert/log/export?${new URLSearchParams({ format, ...filter })}`;
  const views = <K extends string>(
    label: string,
    key: "period" | "level" | "role",
    options: Record<K, string>,
  ) => (
    <Views
      label={label}
      items={(Object.keys(options) as K[]).map((k) => ({
        href: link({ [key]: k }),
        text: options[k],
        on: filter[key] === k,
      }))}
    />
  );

  return (
    <>
      <Top
        title="Assessment log"
        lead="Every assessment a visitor let us keep, whether or not it went to an expert. The same result shown again counts once and raises “seen”. Up to 5,000. Times are UTC."
        side={
          <div className="acts">
            <a className="btn btn-line btn-small" href={exportHref("csv")} download>
              Spreadsheet (CSV)
            </a>
            <a className="btn btn-line btn-small" href={exportHref("json")} download>
              Full data (JSON)
            </a>
          </div>
        }
      />
      <ol className="chart" aria-label="Finished per day, the last 14 days, oldest first">
        {days.map((d, i) => (
          <li
            key={d.day}
            style={{ "--h": d.count / most } as React.CSSProperties}
            data-today={i === days.length - 1 || undefined}
          >
            <span className="sr">{d.day}: </span>
            {d.count}
            <i aria-hidden="true" />
          </li>
        ))}
      </ol>
      <p className="chart-days" aria-hidden="true">
        <span>{days[0]?.day}</span>
        <span>Today</span>
      </p>
      <div className="filters">
        {views("Period", "period", PERIODS)}
        {views("Result", "level", LEVEL_FILTERS)}
        {views("Role", "role", ROLES)}
      </div>
      {rows.length === 0 ? (
        <Empty title="No assessments match.">
          <p>Try another filter.</p>
          <Link className="btn btn-line" href="/expert/log">
            Clear filters
          </Link>
        </Empty>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Assessments table">
          <table className="dtable">
            <caption>
              {rows.length === all.length
                ? many(all.length, "assessment")
                : `${rows.length} of ${all.length} assessments`}
            </caption>
            <thead>
              <tr>
                <th scope="col">Tool and company</th>
                <th scope="col">Finished</th>
                <th scope="col">Role</th>
                <th scope="col">Rules</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    <Link href={`/expert/log/${r.id}`}>
                      {r.tool} · {r.company}
                    </Link>
                    {r.link && <small>{r.link}</small>}
                  </th>
                  <td data-label="Finished">
                    {time.format(r.createdAt)}
                    {r.seen > 1 && <small>Seen {r.seen} times</small>}
                  </td>
                  <td data-label="Role" style={{ textTransform: "capitalize" }}>
                    {r.role}
                  </td>
                  <td data-label="Rules">
                    <Figure of={r} />
                  </td>
                  <td data-label="Result">
                    {r.level === "automatic"
                      ? "No expert needed"
                      : `Sent: ${LEVEL_LABELS[r.level] ?? r.level}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
