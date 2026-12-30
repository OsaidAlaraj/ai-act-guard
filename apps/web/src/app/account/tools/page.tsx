import { customerStore, MAX_TOOLS_PER_CUSTOMER } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty, Figure } from "../../../brightline/ui";
import { many, tally } from "../../../brightline/words";
import { groupTools, stateWord, summarise } from "../../../lib/inventory";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";
import { ReportActions } from "../SavedActions";
import { AddTool } from "./AddTool";
import { ToolActions } from "./ToolActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your tools", robots: { index: false } };

const day = (date: Date) => date.toISOString().slice(0, 10);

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

  return (
    <AccountShell
      email={customer.email}
      title="Your tools"
      lead={
        tools.length
          ? `${many(summary.tools, "tool")}. ${
              summary.needAction > 0
                ? `${many(summary.needAction, "tool needs", "tools need")} action`
                : "None need action"
            }, ${summary.byState["not-checked"]} not checked yet.`
          : "List every AI tool your firm uses, then check them one by one."
      }
    >
      <AddTool full={tools.length >= MAX_TOOLS_PER_CUSTOMER} />
      {entries.length === 0 ? (
        <Empty title="No tools yet">
          <p>Add the first one above. A name is enough.</p>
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
                {entry.latest ? (
                  <>
                    {entry.needsAction && <p>Needs action</p>}
                    {entry.latest.cannotTell > 0 && (
                      <p>{entry.latest.cannotTell} can’t be told yet</p>
                    )}
                  </>
                ) : (
                  <p>{stateWord("not-checked")}</p>
                )}
                {entry.history.length > 0 && (
                  <details>
                    <summary>{many(entry.history.length, "check")}</summary>
                    <ul>
                      {entry.history.map((r) => (
                        <li key={r.id}>
                          {day(r.createdAt)}: {tally(r)}
                          <ReportActions id={r.id} input={r.input} tool={entry.tool.name} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </div>
              <div className="acts">
                <ToolActions
                  tool={{ id: entry.tool.id, name: entry.tool.name, source: entry.tool.source }}
                  company={entry.latest?.company ?? ""}
                  checked={entry.history.length > 0}
                  kept={entry.history.length}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      {loose.length > 0 && (
        <section className="loose">
          <h2>Saved reports not on a tool</h2>
          <p className="hint">
            {many(loose.length, "saved report is", "saved reports are")} not in a tool.{" "}
            <Link href="/account">See them with your saved reports</Link>.
          </p>
        </section>
      )}
    </AccountShell>
  );
}
