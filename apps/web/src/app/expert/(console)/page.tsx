import { caseStore, testCaseStore } from "@aag/db";
import { LEGAL_CONTENT_VERSION } from "@aag/engine";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database } from "../../../server/expert";
import { expertReason, LEVEL_LABELS } from "../labels";
import { inState, NOT_REFERENCE } from "../case-state";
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
    .slice(0, 5);
  const tests = await testCaseStore(db).list();
  const waiting = cases.filter((c) => !c.done);
  const lawyer = waiting.filter((c) => c.level === "lawyer");
  const byId = new Map(cases.map((c) => [c.id, c]));
  const withReference = tests.filter((t) => t.data.reference).length;

  return (
    <div className="expert">
      <h1>Overview</h1>
      <p className="muted">Where things stand, and what needs you first.</p>

      <ul className="tiles" aria-label="Summary">
        <li>
          <Link href="/expert/cases?show=waiting">
            <strong>{waiting.length}</strong>
            <span>Cases waiting for an answer</span>
          </Link>
        </li>
        <li>
          <Link href="/expert/cases?show=waiting&level=lawyer">
            <strong>{lawyer.length}</strong>
            <span>of them need a lawyer</span>
          </Link>
        </li>
        <li>
          <Link href="/expert/cases?show=answered">
            <strong>{cases.length - waiting.length}</strong>
            <span>Cases answered</span>
          </Link>
        </li>
        <li>
          <Link href="/expert/test-cases">
            <strong>{tests.length}</strong>
            <span>Test cases, {withReference} with a reference answer</span>
          </Link>
        </li>
      </ul>

      <section className="card" aria-labelledby="first">
        <h2 id="first">Needs you first</h2>
        {waiting.length === 0 ? (
          <p className="muted">
            Nothing is waiting. New cases appear here when a result is sent to an expert.
          </p>
        ) : (
          <ul className="rows">
            {waiting.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link href={`/expert/${c.id}`}>
                  <strong>
                    {c.tool} · {c.company}
                  </strong>
                  <span>
                    {LEVEL_LABELS[c.level] ?? c.level} ·{" "}
                    {c.highStakes ? "High stakes" : "Not high stakes"} · {day.format(c.createdAt)}
                  </span>
                  <span className="muted">{expertReason(c.reasons[0] ?? "")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {waiting.length > 5 && (
          <p>
            <Link href="/expert/cases?show=waiting">See all {waiting.length} waiting cases</Link>
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="latest">
        <h2 id="latest">Latest answers</h2>
        {recent.length === 0 ? (
          <p className="muted">No answers written yet.</p>
        ) : (
          <ul className="rows">
            {recent.map((a) => {
              const c = byId.get(a.caseId);
              return (
                <li key={`${a.caseId}-${a.part}`}>
                  <Link href={`/expert/${a.caseId}`}>
                    <strong>{REFERENCE_LABELS[a.part] ?? a.part}</strong>
                    <span>
                      {c ? `${c.tool} · ${c.company}` : "A case"} · {a.author} ·{" "}
                      {day.format(a.updatedAt)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="muted">
        Legal content version {LEGAL_CONTENT_VERSION}.{" "}
        <Link href="/expert/team">Team and system</Link>
      </p>
    </div>
  );
}
