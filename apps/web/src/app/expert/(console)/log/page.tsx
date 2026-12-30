import { logStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Choose } from "../../../../brightline/choose";
import { Top } from "../../../../brightline/shell";
import { Empty, Figure } from "../../../../brightline/ui";
import { many } from "../../../../brightline/words";
import { currentExpert, database } from "../../../../server/expert";
import { moment } from "../../format";
import { LEVEL_LABELS } from "../../labels";
import { byDay, filterLog, LEVEL_FILTERS, PERIODS } from "../../log-data";

export const metadata = { title: "Assessment log" };

const ROLES = {
  all: "Any role",
  provider: "Provider",
  deployer: "Deployer",
  both: "Both",
  unknown: "Unclear",
} as const;

const pick = <T extends object>(table: T, given: string | undefined, fallback: keyof T) =>
  given && Object.hasOwn(table, given) ? given : String(fallback);

const SHOWN = 50;

export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; level?: string; role?: string; more?: string }>;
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
  const shown = given.more ? rows.length : SHOWN;
  const days = byDay(all, 14).reverse();
  const most = Math.max(1, ...days.map((d) => d.count));
  const exportHref = (format: "csv" | "json") =>
    `/expert/log/export?${new URLSearchParams({ format, ...filter })}`;
  const clear = new URLSearchParams(Object.entries(filter).filter(([, v]) => v !== "all"));
  clear.set("more", "1");

  return (
    <>
      <Top
        title="Assessment log"
        lead="Every assessment a visitor finished, whether or not it went to an expert. The same result shown again counts once and raises “seen”. Times are UTC. The log keeps up to 5,000."
        side={
          <div className="acts">
            <a className="btn btn-line btn-small" href={exportHref("csv")} download>
              Download CSV
            </a>
            <a className="btn btn-line btn-small" href={exportHref("json")} download>
              Download JSON
            </a>
          </div>
        }
      />
      <ol className="chart" aria-label="Finished per day, the last 14 days">
        {days.map((x, i) => (
          <li
            key={x.day}
            style={{ "--h": x.count / most } as React.CSSProperties}
            data-today={i === days.length - 1 || undefined}
          >
            <span className="sr">{x.day}: </span>
            {x.count}
            <i aria-hidden="true" />
          </li>
        ))}
      </ol>
      <p className="chart-days" aria-hidden="true">
        <span>{days[0]?.day}</span>
        <span>Today</span>
      </p>
      <div className="filters">
        <Choose label="Period" name="period" options={PERIODS} value={filter.period} empty="all" />
        <Choose
          label="Result"
          name="level"
          options={LEVEL_FILTERS}
          value={filter.level}
          empty="all"
        />
        <Choose label="Role" name="role" options={ROLES} value={filter.role} empty="all" />
      </div>
      {rows.length === 0 ? (
        <Empty title="No assessments match.">
          <p>Try another filter.</p>
          <Link className="btn btn-line" href="/expert/log">
            Clear filters
          </Link>
        </Empty>
      ) : (
        <>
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
              {rows.slice(0, shown).map((r) => (
                <tr key={r.id}>
                  <th scope="row">
                    <Link href={`/expert/log/${r.id}`}>{r.tool}</Link>
                    <small>{r.company}</small>
                  </th>
                  <td data-label="Finished">
                    {moment.format(r.createdAt)}
                    {r.seen > 1 && <small>Seen {r.seen} times</small>}
                  </td>
                  <td data-label="Role">{ROLES[r.role as keyof typeof ROLES] ?? r.role}</td>
                  <td data-label="Rules">
                    <Figure
                      of={{
                        applies: r.applies,
                        cannotTell: r.cannotTell,
                        doesNotApply: r.doesNotApply,
                      }}
                    />
                  </td>
                  <td data-label="Result">
                    {r.level === "automatic"
                      ? "No expert needed"
                      : `${LEVEL_LABELS[r.level] ?? r.level} recommended`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > shown && (
            <p className="more">
              <Link className="btn btn-line" href={`/expert/log?${clear}`}>
                Show all {rows.length}
              </Link>
            </p>
          )}
        </>
      )}
    </>
  );
}
