import { caseStore, testCaseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { many } from "../../../brightline/words";
import { currentExpert, database } from "../../../server/expert";
import { caseVerdicts, stepOf } from "../case-standing";
import { inState, NOT_REFERENCE } from "../case-state";
import { CaseRow, Top } from "../desk-parts";
import { REFERENCE_LABELS } from "../parts";
import { day } from "../Queue";

export const metadata = { title: "Overview" };

export default async function OverviewPage() {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const db = await database();
  const cases = await inState(caseStore(db));
  const recent = (await caseStore(db).recentAnswers(50))
    .filter((a) => !NOT_REFERENCE.has(a.part))
    .slice(0, 6);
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
            <Link href="/expert/cases?show=waiting">
              {many(waiting.length, "case waits", "cases wait")}
            </Link>{" "}
            for an answer
            {lawyer.length > 0 && (
              <>
                ,{" "}
                <Link href="/expert/cases?show=waiting&level=lawyer">
                  {lawyer.length} for a lawyer
                </Link>
              </>
            )}
            .
          </>
        ) : (
          "Nothing is waiting."
        )}
      </p>
      <p className="hint">
        <Link href="/expert/cases?show=answered">{cases.length - waiting.length} answered</Link>
        {" · "}
        <Link href="/expert/test-cases">
          {many(tests.length, "test case")}, {withReference} with a reference answer
        </Link>
      </p>
      <div className="dtwo">
        <section aria-labelledby="first">
          <h2 id="first">Needs you first</h2>
          {waiting.length === 0 ? (
            <p>Nothing is waiting. New cases appear here when a result is sent to an expert.</p>
          ) : (
            <ul>
              {first.slice(0, 5).map((c) => (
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
          )}
          {waiting.length > 5 && (
            <p>
              <Link href="/expert/cases?show=waiting">See all {waiting.length} waiting cases</Link>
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
                        {c ? `${c.tool}, ${c.company}` : "A case"}. {a.author},{" "}
                        {day.format(a.updatedAt)}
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
