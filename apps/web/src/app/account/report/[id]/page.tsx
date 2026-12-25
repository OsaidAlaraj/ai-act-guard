import { customerStore, todoStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FlowWindow } from "../../../../components/FlowWindow";
import { currentCustomer } from "../../../../server/account";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";
import { keyedTasks, plainId, today } from "../../../../server/report-todos";
import { Tracker } from "./Tracker";

import "../../../keel-question.css";
import "../../../keel-report.css";
import "../../../keel-account.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "To-do tracker", robots: { index: false } };

/** A malformed escape in the address is a missing page, not an error. */
function safeDecode(id: string): string | undefined {
  try {
    return decodeURIComponent(id);
  } catch {
    return undefined;
  }
}

/** The to-dos of one saved report, each with an owner, a due date, a status and a note. */
export default async function TrackerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (mailMode() === "closed") notFound();
  const customer = await currentCustomer();
  if (!customer) redirect("/account");
  const db = await database();
  // Only this customer's own report: another account's id looks the same as one that is not there.
  const reportId = safeDecode(id);
  const report =
    reportId && plainId(reportId, 100)
      ? await customerStore(db).report(customer.id, reportId)
      : undefined;
  if (!report) notFound();
  const stored = await todoStore(db).forReport(customer.id, report.id);
  const name = `${report.tool}${report.company ? ` at ${report.company}` : ""}`;

  return (
    <FlowWindow subject={name} where="To-do tracker">
      <section className="keel-saved keel-tracker">
        <p>
          <Link href="/account" className="keel-back">
            ← Your saved reports
          </Link>
        </p>
        <h1>To-do tracker</h1>
        <p className="keel-muted">
          {name}. Indicative assessment, not legal advice. AI-generated. Notes are only for you.
        </p>
        <Tracker
          reportId={report.id}
          today={today()}
          tasks={keyedTasks(report.input).map(({ key, title, lane, due, who, because }) => ({
            key,
            title,
            lane,
            due,
            who,
            because,
          }))}
          stored={stored.map(({ key, owner, due, status, note }) => ({
            key,
            owner,
            due,
            status,
            note,
          }))}
        />
      </section>
    </FlowWindow>
  );
}
