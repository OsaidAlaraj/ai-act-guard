import { caseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Choose } from "../../../../brightline/choose";
import { Top } from "../../../../brightline/shell";
import { Empty } from "../../../../brightline/ui";
import { many } from "../../../../brightline/words";
import { currentExpert, database } from "../../../../server/expert";
import { caseVerdicts, stepOf } from "../../case-standing";
import { inState } from "../../case-state";
import { DeskRow } from "../../DeskRow";
import { moment } from "../../format";

export const metadata = { title: "Cases" };

const SHOW = { waiting: "Waiting", answered: "Answered", all: "All" } as const;
type Show = keyof typeof SHOW;
const LEVELS = {
  all: "Anyone",
  lawyer: "Lawyer",
  "compliance-expert": "AI Act expert",
} as const;

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string; level?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const given = await searchParams;
  const show: Show =
    given.show && Object.hasOwn(SHOW, given.show) ? (given.show as Show) : "waiting";
  const level = given.level && Object.hasOwn(LEVELS, given.level) ? given.level : "all";
  const store = caseStore(await database());
  const all = await inState(store);
  const byLevel = all.filter((c) => level === "all" || c.level === level);
  const counts: Record<Show, number> = {
    all: byLevel.length,
    waiting: byLevel.filter((c) => !c.done).length,
    answered: byLevel.filter((c) => c.done).length,
  };
  const waitingAll = all.filter((c) => !c.done).length;
  const rows = byLevel.filter((c) => show === "all" || (show === "waiting") === !c.done);
  // Lawyer cases first, then those who asked for a reply, then the oldest.
  const order = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    show === "waiting"
      ? Number(b.level === "lawyer") - Number(a.level === "lawyer") ||
        Number(!!b.contact) - Number(!!a.contact) ||
        a.createdAt.getTime() - b.createdAt.getTime()
      : b.createdAt.getTime() - a.createdAt.getTime();

  return (
    <>
      <Top
        title="Cases"
        lead={`${many(waitingAll, "case")} waiting, ${all.length - waitingAll} answered.`}
      />
      <div className="filters">
        <Choose
          label="Show"
          icon="filter"
          name="show"
          options={Object.fromEntries(
            (Object.keys(SHOW) as Show[]).map((k) => [k, `${SHOW[k]} ${counts[k]}`]),
          )}
          value={show}
          empty="waiting"
        />
        <Choose
          label="Reviewer"
          icon="user"
          name="level"
          options={LEVELS}
          value={level}
          empty="all"
        />
      </div>
      {rows.length === 0 ? (
        show === "waiting" && level === "all" ? (
          <Empty title="Your desk is clear.">
            <p>New cases appear here when a customer sends a result to an expert.</p>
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
        <ul className="crows">
          {[...rows].sort(order).map((c) => (
            <DeskRow
              key={c.id}
              id={c.id}
              tool={c.tool}
              company={c.company}
              level={c.level}
              date={`${moment.format(c.createdAt)} UTC`}
              reason={c.reasons[0] ?? ""}
              counts={caseVerdicts(c.input)}
              step={stepOf(c)}
              asks={c.contact ?? undefined}
              changed={c.changed ?? undefined}
            />
          ))}
        </ul>
      )}
    </>
  );
}
