import { caseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty } from "../../../../brightline/ui";
import { currentExpert, database } from "../../../../server/expert";
import { caseVerdicts, stepOf } from "../../case-standing";
import { inState } from "../../case-state";
import { CaseRow, Top, Views } from "../../desk-parts";
import { many } from "../../../../brightline/words";

export const metadata = { title: "Cases" };

const SHOW = { all: "All", waiting: "Waiting", answered: "Answered" } as const;
type Show = keyof typeof SHOW;
const LEVELS = {
  all: "Any level",
  lawyer: "Lawyer",
  "compliance-expert": "AI Act expert",
} as const;

const href = (show: string, level: string) => {
  const query = new URLSearchParams();
  if (show !== "all") query.set("show", show);
  if (level !== "all") query.set("level", level);
  return `/expert/cases${query.size ? `?${query}` : ""}`;
};

/** The one big sentence of the screen: what is waiting, in words. */
function sentence(waiting: number) {
  if (waiting === 0) return "No cases are waiting for you.";
  return waiting === 1 ? "One case is waiting for you." : `${waiting} cases are waiting for you.`;
}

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
  const byLevel = all.filter((c) => level === "all" || c.level === level);
  const counts: Record<Show, number> = {
    all: byLevel.length,
    waiting: byLevel.filter((c) => !c.done).length,
    answered: byLevel.filter((c) => c.done).length,
  };
  const waitingAll = all.filter((c) => !c.done).length;
  const rows = byLevel.filter((c) => show === "all" || (show === "waiting") === !c.done);

  const group = (title: string, id: string, list: typeof rows) =>
    list.length > 0 && (
      <section aria-labelledby={id} key={id}>
        <h2 id={id}>
          {title} · {list.length}
        </h2>
        <ul>
          {list.map((c) => (
            <CaseRow
              key={c.id}
              id={c.id}
              tool={c.tool}
              company={c.company}
              level={c.level}
              highStakes={c.highStakes}
              at={c.createdAt}
              reason={c.reasons[0] ?? ""}
              counts={caseVerdicts(c.input)}
              step={stepOf(c)}
              contact={c.contact}
              changed={c.changed}
            />
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <Top
        title={level === "all" && show !== "answered" ? sentence(waitingAll) : "Cases"}
        lead={`Results sent to an expert. Lawyer cases come first, then the newest. ${many(waitingAll, "case")} waiting, ${all.length - waitingAll} answered.`}
      />
      <div className="filters">
        <Views
          label="Show"
          items={(Object.keys(SHOW) as Show[]).map((key) => ({
            href: href(key, level),
            text: SHOW[key],
            on: key === show,
            count: counts[key],
          }))}
        />
        <Views
          label="Review level"
          items={Object.entries(LEVELS).map(([key, text]) => ({
            href: href(show, key),
            text,
            on: key === level,
          }))}
        />
      </div>
      {rows.length === 0 ? (
        show !== "answered" && level === "all" && counts.waiting === 0 ? (
          <Empty title="Your desk is clear.">
            <p>
              New cases show up here when a company sends a result for review. Cases you have
              answered stay under “Answered”.
            </p>
            <Link className="btn btn-line" href="/expert/cases?show=answered">
              See answered cases
            </Link>
          </Empty>
        ) : (
          <Empty title="No cases match.">
            <p>Try another filter.</p>
            <Link className="btn btn-line" href="/expert/cases">
              Clear filters
            </Link>
          </Empty>
        )
      ) : (
        <>
          {group(
            "Needs your review",
            "needs",
            rows.filter((c) => !c.done),
          )}
          {group(
            "Answered",
            "answered",
            rows.filter((c) => c.done),
          )}
        </>
      )}
    </>
  );
}
