import { caseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { Button } from "../../../../components/ui/button";
import { Card } from "../../../../components/ui/card";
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
      <section aria-labelledby={id} key={id} className="flex flex-col gap-3">
        <h2 id={id} className="text-[13px] font-medium text-muted-foreground uppercase">
          {title} · {list.length}
        </h2>
        <ul className="rise flex flex-col gap-3">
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
    <div className="shad-page rise flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[2rem] leading-tight">
          {level === "all" && show !== "answered" ? sentence(waitingAll) : "Cases"}
        </h1>
        <p className="text-muted-foreground">
          Results sent to an expert. Lawyer cases come first, then the newest. The bar shows how far
          each case has come.
        </p>
      </div>

      <nav className="flex gap-5" aria-label="Show">
        {(Object.keys(SHOW) as Show[]).map((key) => (
          <Link
            key={key}
            className="flex gap-2 text-muted-foreground transition-colors duration-200 hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
            href={href(key, level)}
            aria-current={key === show ? "page" : undefined}
          >
            {SHOW[key]}
            <span>{counts[key]}</span>
          </Link>
        ))}
      </nav>
      <nav className="flex flex-wrap gap-2" aria-label="Review level">
        {Object.entries(LEVELS).map(([key, label]) => (
          <Button key={key} size="sm" variant={key === level ? "default" : "outline"} asChild>
            <Link href={href(show, key)} aria-current={key === level ? "page" : undefined}>
              {label}
            </Link>
          </Button>
        ))}
      </nav>

      {rows.length === 0 ? (
        show !== "answered" && level === "all" && counts.waiting === 0 ? (
          <Card className="items-center gap-3 border-0 bg-muted px-6 py-10 text-center">
            <Inbox aria-hidden="true" className="size-6 text-muted-foreground" />
            <h2 className="text-xl">Your desk is clear.</h2>
            <p className="max-w-prose text-sm text-muted-foreground">
              New cases show up here when a company sends a result for review. Cases you have
              answered stay under “Answered”.
            </p>
            <Button variant="outline" size="sm" asChild>
              <Link href="/expert/cases?show=answered">See answered cases</Link>
            </Button>
          </Card>
        ) : (
          <p className="text-muted-foreground">No cases match. Try another filter.</p>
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
