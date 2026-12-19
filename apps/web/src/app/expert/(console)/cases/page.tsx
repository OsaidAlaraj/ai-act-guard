import { caseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VerdictMark } from "../../../../components/keel/VerdictDisc";
import { buttonClass } from "../../../../components/keel/Button";
import { currentExpert, database } from "../../../../server/expert";
import { caseVerdicts, headline, stepOf } from "../../case-standing";
import { inState } from "../../case-state";
import { DeskRow } from "../../DeskRow";
import { moment } from "../../Queue";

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

  const group = (title: string, id: string, list: typeof rows) =>
    list.length > 0 && (
      <section aria-labelledby={id} key={id}>
        <h2 id={id} className="keel-label desk-group">
          {title} · {list.length}
        </h2>
        <ul className="desk-rows">
          {list.map((c) => {
            const found = caseVerdicts(c.input);
            return (
              <DeskRow
                key={c.id}
                id={c.id}
                tool={c.tool}
                company={c.company}
                role={c.role}
                level={c.level}
                highStakes={c.highStakes}
                date={`${moment.format(c.createdAt)} UTC`}
                reason={c.reasons[0] ?? ""}
                verdict={found && headline(found)}
                counts={found}
                step={stepOf(c)}
                people={c.authors}
                note={
                  c.contact
                    ? `Asks for a reply: ${c.contact}`
                    : c.changed
                      ? c.changed.includes(" · ")
                        ? `${c.changed.split(" · ").length} answers changed`
                        : `Changed: ${c.changed}`
                      : undefined
                }
              />
            );
          })}
        </ul>
      </section>
    );

  return (
    <div className="expert desk">
      <p className="keel-label">Expert desk</p>
      <h1 className="keel-headline desk-headline">
        {level === "all" && show !== "answered" ? sentence(waitingAll) : "Cases"}
      </h1>
      <p className="desk-sub">
        Results sent to an expert. Lawyer cases come first, then the newest. The bar shows how far
        each case has come.
      </p>

      <nav className="desk-tabs" aria-label="Show">
        {(Object.keys(SHOW) as Show[]).map((key) => (
          <Link
            key={key}
            className="keel-tab"
            href={href(key, level)}
            aria-current={key === show ? "page" : undefined}
          >
            {SHOW[key]}
            <small>{counts[key]}</small>
          </Link>
        ))}
      </nav>
      <nav className="desk-levels" aria-label="Review level">
        {Object.entries(LEVELS).map(([key, label]) => (
          <Link key={key} href={href(show, key)} aria-current={key === level ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        show !== "answered" && level === "all" && counts.waiting === 0 ? (
          <div className="desk-empty">
            <VerdictMark verdict="applies" />
            <h2>Your desk is clear.</h2>
            <p>
              New cases show up here when a company sends a result for review. Cases you have
              answered stay under “Answered”.
            </p>
            <Link className={buttonClass("secondary")} href="/expert/cases?show=answered">
              See answered cases
            </Link>
          </div>
        ) : (
          <p className="desk-none">No cases match. Try another filter.</p>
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
    </div>
  );
}
