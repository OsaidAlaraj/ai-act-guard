import { helpStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { STATUS_LABEL } from "../../../../lib/help";
import { currentExpert, database } from "../../../../server/expert";
import "../../../keel-help.css";

export const metadata = { title: "Help requests" };

const day = (date: Date) => date.toISOString().slice(0, 10);

export default async function HelpListPage() {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const store = helpStore(await database());
  await store.purgeExpiredFiles();
  const cases = await store.listForExperts();
  return (
    <div className="expert desk">
      <h1 className="keel-headline">Help requests</h1>
      <p className="desk-sub">
        Requests customers sent from a to-do. Replies are general information, not legal advice.
      </p>
      {cases.length === 0 ? (
        <p>No help requests yet.</p>
      ) : (
        <ul className="keel-help-cases">
          {cases.map((c) => (
            <li key={c.id} className="keel-help-case">
              <Link href={`/expert/help/${c.id}`}>
                {c.company} · {c.tool}: {c.documentType}
              </Link>
              <span className="keel-help-meta">
                Status: {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]} · {day(c.createdAt)}
                {c.lastAuthor === "customer" ? " · customer replied" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
