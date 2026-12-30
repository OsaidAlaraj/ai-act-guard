import { caseStore, testCaseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database } from "../../../server/expert";
import { DeskRow } from "../DeskRow";
import { caseVerdicts, stepOf } from "../case-standing";
import { Top } from "../../../brightline/shell";
import { many } from "../../../brightline/words";
import { inState, NOT_REFERENCE } from "../case-state";
import { REFERENCE_LABELS } from "../parts";
import { day, moment } from "../format";

export const metadata = { title: "Overview" };

export default async function OverviewPage() {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const db = await database();
  const cases = await inState(caseStore(db));
  const recent = (await caseStore(db).recentAnswers(50))
    .filter((a) => !NOT_REFERENCE.has(a.part))
    .slice(0, 5);
  const tests = await testCaseStore(db).list();
  const waiting = cases.filter((c) => !c.done);
  const lawyer = waiting.filter((c) => c.level === "lawyer");
  const byId = new Map(cases.map((c) => [c.id, c]));
  const withReference = tests.filter((t) => t.data.reference).length;

  const first = [...waiting].sort(
    (a, b) =>
      Number(b.level === "lawyer") - Number(a.level === "lawyer") ||
      Number(!!b.contact) - Number(!!a.contact) ||
      a.createdAt.getTime() - b.createdAt.getTime(),
  );
  return (
    <>
      <Top title="Overview" lead="Where things stand, and what needs you first." />
      <p className="dsum">
        {waiting.length ? (
          <>
            <Link href="/expert/cases">{many(waiting.length, "case waits", "cases wait")}</Link> for
            an answer
            {lawyer.length > 0 && (
              <>
                , <Link href="/expert/cases?level=lawyer">{lawyer.length} for a lawyer</Link>
              </>
            )}
            .
          </>
        ) : (
          "Nothing is waiting."
        )}{" "}
        {cases.length - waiting.length} answered. {tests.length}{" "}
        <Link href="/expert/test-cases">test cases</Link>, {withReference} with a reference answer.
      </p>
      <div className="dtwo">
        <section aria-labelledby="first">
          <h2 id="first">Needs you first</h2>
          {first.length ? (
            <ul>
              {first.slice(0, 5).map((c) => (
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
          ) : (
            <p>Nothing is waiting. New cases appear here when a result is sent to an expert.</p>
          )}
          {waiting.length > 5 && (
            <p>
              <Link href="/expert/cases">See all {waiting.length} waiting cases</Link>
            </p>
          )}
        </section>
        <section aria-labelledby="latest">
          <h2 id="latest">Latest answers</h2>
          {recent.length === 0 ? (
            <p>No answers written yet.</p>
          ) : (
            <ul className="latest">
              {recent.map((a) => {
                const c = byId.get(a.caseId);
                return (
                  <li key={`${a.caseId}-${a.part}`}>
                    <Link href={`/expert/${a.caseId}`}>
                      <b>{REFERENCE_LABELS[a.part] ?? a.part}</b>
                      <small>
                        {c ? `${c.tool}, ${c.company}. ` : ""}
                        {a.author}, {day.format(a.updatedAt)}
                      </small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
