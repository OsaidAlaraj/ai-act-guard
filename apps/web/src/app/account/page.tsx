import { customerStore } from "@aag/db";
import Link from "next/link";
import { buttonClass } from "../../components/keel/Button";
import { COUNT_WORD } from "../../components/keel/verdict";
import { FlowWindow } from "../../components/FlowWindow";
import { currentCustomer } from "../../server/account";
import { database } from "../../server/expert";
import { mailMode } from "../../server/mail";
import { SavedActions } from "./SavedActions";
import { SignInForm } from "./SignInForm";

import "../keel-question.css";
import "../keel-account.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your saved reports", robots: { index: false } };

const day = (date: Date) => date.toISOString().slice(0, 10);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ link?: string; deleted?: string }>;
}) {
  const { link, deleted } = await searchParams;
  const closed = mailMode() === "closed";
  const customer = closed ? undefined : await currentCustomer();
  const reports = customer ? await customerStore(await database()).reports(customer.id) : [];

  return (
    <FlowWindow where="Your reports">
      <section className="keel-saved">
        <h1>Your saved reports</h1>
        <p className="keel-muted">Indicative assessments, not legal advice. AI-generated.</p>
        {closed && <p>Accounts are not open on this site yet.</p>}
        {deleted && (
          <p className="keel-account-card" role="status">
            Your account and its reports are deleted.
          </p>
        )}
        {link === "expired" && (
          <p className="error" role="alert">
            That link has been used or has run out. Ask for a new one below.
          </p>
        )}
        {!closed && !customer && (
          <>
            <p>Enter your email and we send you a link to open your reports.</p>
            <SignInForm />
          </>
        )}
        {customer && (
          <>
            <p className="keel-muted">Signed in as {customer.email}</p>
            {reports.length === 0 ? (
              <p>
                You have no saved reports yet. Finish a check, then choose “Save to my account”.
              </p>
            ) : (
              <ul className="keel-saved-list">
                {reports.map((r) => (
                  <li key={r.id} className="keel-saved-item">
                    <div>
                      <h2>
                        {r.tool}
                        {r.company ? ` at ${r.company}` : ""}
                      </h2>
                      <p>
                        {day(r.createdAt)} · {r.applies} {COUNT_WORD.applies} · {r.cannotTell}{" "}
                        {COUNT_WORD["cannot-tell"]} · {r.doesNotApply}{" "}
                        {COUNT_WORD["does-not-apply"]}
                      </p>
                    </div>
                    <div className="keel-saved-actions">
                      <SavedActions
                        input={r.input}
                        name={`${r.tool}${r.company ? ` at ${r.company}` : ""}`}
                      />
                      <Link
                        href={`/account/report/${encodeURIComponent(r.id)}`}
                        className={buttonClass("secondary")}
                        aria-label={`To-do tracker for ${r.tool}`}
                      >
                        To-do tracker
                      </Link>
                      <form action="/api/account/delete-report" method="post">
                        <input type="hidden" name="id" value={r.id} />
                        <button
                          type="submit"
                          className="keel-btn keel-btn--secondary"
                          aria-label={`Delete ${r.tool}`}
                        >
                          Delete
                        </button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="keel-saved-foot">
              <form action="/api/account/sign-out" method="post">
                <button type="submit" className="keel-btn keel-btn--secondary">
                  Sign out
                </button>
              </form>
              <details>
                <summary>Delete my account</summary>
                <p>This deletes your email and every saved report. It cannot be undone.</p>
                <form action="/api/account/delete" method="post">
                  <button type="submit" className="keel-btn keel-btn--secondary">
                    Yes, delete my account
                  </button>
                </form>
              </details>
            </div>
          </>
        )}
      </section>
    </FlowWindow>
  );
}
