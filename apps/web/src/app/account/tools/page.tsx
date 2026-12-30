import { customerStore, MAX_TOOLS_PER_CUSTOMER } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { day } from "../../../brightline/dates";
import { Empty, Figure } from "../../../brightline/ui";
import { many } from "../../../brightline/words";
import { groupTools, stateWord, summarise } from "../../../lib/inventory";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";
import { SavedActions } from "../SavedActions";
import { AddTool } from "./AddTool";
import { ToolActions } from "./ToolActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your tools", robots: { index: false } };

const checks = (n: number) => many(n, "check");

export default async function ToolsPage() {
  const customer = mailMode() === "closed" ? undefined : await currentCustomer();
  // Nobody signed in sees nothing of any list: they are sent to sign in.
  if (!customer) redirect("/account");
  const store = customerStore(await database());
  const [tools, reports] = await Promise.all([
    store.tools(customer.id),
    store.reports(customer.id),
  ]);
  const { entries, loose } = groupTools(tools, reports);
  const summary = summarise(entries);
  const notChecked = summary.byState["not-checked"];

  return (
    <AccountShell
      email={customer.email}
      title="Your tools"
      lead={
        <>
          List every AI tool your firm uses, then check them one by one. Indicative assessments, not
          legal advice. AI-generated.
        </>
      }
    >
      {summary.tools > 0 && (
        <p className="glance" role="group" aria-label="Your tools at a glance">
          <b>{many(summary.tools, "tool")}</b>. {summary.needAction} of them{" "}
          {summary.needAction === 1 ? "has" : "have"} rules that apply, {notChecked} not checked
          yet.
        </p>
      )}
      <AddTool full={tools.length >= MAX_TOOLS_PER_CUSTOMER} />
      {entries.length === 0 ? (
        <Empty title="No tools yet" icon="wrench">
          <p>
            You have no tools on your list yet. Add the AI tools your company uses, one at a time,
            and check each one.
          </p>
        </Empty>
      ) : (
        <ol className="tools">
          {entries.map((entry) => (
            <li key={entry.tool.id} className="tool">
              {entry.latest ? <Figure of={entry.latest} /> : <p className="figure" />}
              <div>
                <h2>{entry.tool.name}</h2>
                {entry.tool.source && <p className="tool-src">{entry.tool.source}</p>}
              </div>
              <div className="tool-mark">
                {entry.latest && entry.state !== "not-checked" ? (
                  <p>
                    {stateWord(entry.state)}
                    {entry.needsAction && <b> · Needs action</b>}. Last checked{" "}
                    {day(entry.latest.createdAt)}, {checks(entry.history.length)}.
                  </p>
                ) : (
                  <p>Not checked yet</p>
                )}
                {entry.history.length > 0 && (
                  <details>
                    <summary>History of {entry.tool.name}</summary>
                    <ul>
                      {entry.history.map((r) => (
                        <li key={r.id}>
                          {day(r.createdAt)}: {r.applies} apply, {r.cannotTell} can’t tell yet,{" "}
                          {r.doesNotApply} don’t apply{" "}
                          <SavedActions
                            small
                            refresh={false}
                            input={r.input}
                            name={`${entry.tool.name}, ${day(r.createdAt)}`}
                          />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <ToolActions
                tool={{ id: entry.tool.id, name: entry.tool.name, source: entry.tool.source }}
                company={entry.latest?.company ?? ""}
                checked={entry.history.length > 0}
                kept={entry.history.length}
              />
            </li>
          ))}
        </ol>
      )}
      {loose.length > 0 && (
        <p className="hint loose-note">
          {loose.length} saved {loose.length === 1 ? "report is" : "reports are"} not in a tool.{" "}
          <Link href="/account">See them with your saved reports</Link>.
        </p>
      )}
    </AccountShell>
  );
}
