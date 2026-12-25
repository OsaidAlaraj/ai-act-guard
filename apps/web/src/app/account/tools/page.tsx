import { customerStore, MAX_TOOLS_PER_CUSTOMER } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FlowWindow } from "../../../components/FlowWindow";
import { VerdictDisc } from "../../../components/keel/VerdictDisc";
import { tallyText } from "../../../components/keel/verdict";
import { groupTools, stateWord, summarise, type ToolState } from "../../../lib/inventory";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { mailMode } from "../../../server/mail";
import { SavedActions } from "../SavedActions";
import { AddTool } from "./AddTool";
import { ToolActions } from "./ToolActions";

import "../../keel-question.css";
import "../../keel-account.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your tools", robots: { index: false } };

const day = (date: Date) => date.toISOString().slice(0, 10);
const checks = (n: number) => `${n} ${n === 1 ? "check" : "checks"}`;
const SUMMARY_ORDER: readonly ToolState[] = [
  "applies",
  "cannot-tell",
  "does-not-apply",
  "not-checked",
];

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

  const addForm = <AddTool full={tools.length >= MAX_TOOLS_PER_CUSTOMER} />;

  return (
    <FlowWindow where="Your tools">
      <section className="keel-saved keel-tools">
        <h1 id="tools-title" tabIndex={-1}>
          Your tools
        </h1>
        <p className="keel-muted">Indicative assessments, not legal advice. AI-generated.</p>
        <p className="keel-tools-nav">
          <Link href="/account">All saved reports</Link>
        </p>

        {summary.tools > 0 && (
          <div
            className="keel-account-card keel-tools-summary"
            role="group"
            aria-label="Your tools at a glance"
          >
            <p>
              <b>{summary.tools}</b> {summary.tools === 1 ? "tool" : "tools"}
              {summary.needAction > 0 ? (
                <>
                  {" · "}
                  <b>{summary.needAction}</b> {summary.needAction === 1 ? "needs" : "need"} action
                </>
              ) : (
                " · none need action"
              )}
            </p>
            <ul className="keel-tools-counts">
              {SUMMARY_ORDER.map((state) => (
                <li key={state}>
                  <b>{summary.byState[state]}</b> {stateWord(state)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {entries.length === 0 && addForm}

        {entries.length === 0 ? (
          <p>
            You have no tools on your list yet. Add the AI tools your company uses, one at a time,
            and check each one.
          </p>
        ) : (
          <ul className="keel-saved-list">
            {entries.map((entry) => (
              <li key={entry.tool.id} className="keel-saved-item keel-tool">
                <div className="keel-tool-main">
                  <h2>{entry.tool.name}</h2>
                  {entry.tool.source && <p className="keel-tool-source">{entry.tool.source}</p>}
                  {entry.latest && entry.counts && entry.state !== "not-checked" ? (
                    <>
                      <p className="keel-tool-state">
                        <VerdictDisc verdict={entry.state} />
                        {entry.needsAction && <b className="keel-tool-action">Needs action</b>}
                      </p>
                      <p>
                        {tallyText(entry.counts)} · last checked {day(entry.latest.createdAt)} ·{" "}
                        {checks(entry.history.length)}
                      </p>
                    </>
                  ) : (
                    <p className="keel-tool-state">Not checked yet</p>
                  )}
                  {entry.history.length > 0 && (
                    <details className="keel-tool-history">
                      <summary>History of {entry.tool.name}</summary>
                      <ol>
                        {entry.history.map((r) => (
                          <li key={r.id}>
                            <span>
                              {day(r.createdAt)} ·{" "}
                              {tallyText({
                                applies: r.applies,
                                "cannot-tell": r.cannotTell,
                                "does-not-apply": r.doesNotApply,
                              })}
                            </span>
                            <span className="keel-saved-actions">
                              <SavedActions
                                input={r.input}
                                name={`${entry.tool.name}, ${day(r.createdAt)}`}
                              />
                            </span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
                <div className="keel-saved-actions keel-tool-actions">
                  <ToolActions
                    tool={{ id: entry.tool.id, name: entry.tool.name, source: entry.tool.source }}
                    company={entry.latest?.company ?? ""}
                    checked={entry.history.length > 0}
                    kept={entry.history.length}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}

        {entries.length > 0 && addForm}

        {loose.length > 0 && (
          <p className="keel-muted keel-tools-loose">
            {loose.length} saved {loose.length === 1 ? "report is" : "reports are"} not in a tool.{" "}
            <Link href="/account">See them with your saved reports</Link>.
          </p>
        )}
      </section>
    </FlowWindow>
  );
}
