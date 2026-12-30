import { logStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Top } from "../../../../../brightline/shell";
import { many } from "../../../../../brightline/words";
import { restore, view } from "../../../../../lib/flow";
import { currentExpert, database } from "../../../../../server/expert";
import { moment } from "../../../format";
import { expertReason, LEVEL_LABELS } from "../../../labels";
import { Reasoning } from "../../../Reasoning";

export const metadata = { title: "Assessment" };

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
    <>
      <Top
        title={found.tool}
        lead={`${found.company}, finished ${moment.format(found.createdAt)} UTC. Legal content version ${current.result.legalContentVersion}.`}
        side={<Link href="/expert/log">Assessment log</Link>}
      />
      <div className="dtwo">
        <div className="dsections">
          <Reasoning result={current.result} />
        </div>
        <div className="dsections">
          <section>
            <h2>At a glance</h2>
            <dl className="facts2">
              <div>
                <dt>Result</dt>
                <dd>
                  {found.level === "automatic"
                    ? "No expert needed"
                    : `${LEVEL_LABELS[found.level] ?? found.level} recommended`}
                </dd>
              </div>
              <div>
                <dt>Role</dt>
                <dd>{found.role.replace(/^./, (first) => first.toUpperCase())}</dd>
              </div>
              <div>
                <dt>Page given</dt>
                <dd>{found.link || "None"}</dd>
              </div>
              <div>
                <dt>Seen</dt>
                <dd>
                  {many(found.seen, "time")}, last {moment.format(found.lastSeenAt)} UTC
                </dd>
              </div>
            </dl>
          </section>
          {found.reasons.length > 0 && (
            <section>
              <h2>Why an expert is recommended</h2>
              <ul className="reasons2">
                {found.reasons.map((reason) => (
                  <li key={reason}>{expertReason(reason)}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
