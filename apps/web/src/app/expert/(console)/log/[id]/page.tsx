import { logStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { restore, view } from "../../../../../lib/flow";
import { currentExpert, database } from "../../../../../server/expert";
import { expertReason, LEVEL_LABELS } from "../../../labels";
import { Reasoning } from "../../../Reasoning";

export const metadata = { title: "Assessment" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function LoggedAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const found = await logStore(await database()).get(id);
  const current = found && view(restore(found.input));
  if (!found || current?.kind !== "result") notFound();
  return (
    <div className="expert">
      <p>
        <Link href="/expert/log">← Assessment log</Link>
      </p>
      <h1>
        {found.tool} · {found.company}
      </h1>
      <p className="muted">
        Finished {time.format(found.createdAt)} UTC. Legal content version{" "}
        {current.result.legalContentVersion}.
      </p>
      <section className="card">
        <h2>At a glance</h2>
        <dl className="facts">
          <div>
            <dt>Role</dt>
            <dd>{found.role.replace(/^./, (first) => first.toUpperCase())}</dd>
          </div>
          <div>
            <dt>Result</dt>
            <dd>
              {found.level === "automatic"
                ? "No expert needed"
                : `Expert check recommended: ${LEVEL_LABELS[found.level] ?? found.level}`}
            </dd>
          </div>
          <div>
            <dt>Rules</dt>
            <dd>
              {found.applies} apply, {found.cannotTell} can’t tell yet, {found.doesNotApply} don’t
              apply
            </dd>
          </div>
          <div>
            <dt>Page given</dt>
            <dd>{found.link || "None"}</dd>
          </div>
          <div>
            <dt>Shown</dt>
            <dd>
              {found.seen} {found.seen === 1 ? "time" : "times"}, last{" "}
              {time.format(found.lastSeenAt)} UTC
            </dd>
          </div>
        </dl>
        {found.reasons.length > 0 && (
          <>
            <h3>Why it went to an expert</h3>
            <ul>
              {found.reasons.map((reason) => (
                <li key={reason}>{expertReason(reason)}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      <Reasoning result={current.result} />
    </div>
  );
}
