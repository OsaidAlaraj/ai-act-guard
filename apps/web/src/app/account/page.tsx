import { customerStore, helpStore, noticeStore } from "@aag/db";
import Link from "next/link";
import { buttonClass } from "../../components/keel/Button";
import { COUNT_WORD } from "../../components/keel/verdict";
import { FlowWindow } from "../../components/FlowWindow";
import { currentCustomer } from "../../server/account";
import { database } from "../../server/expert";
import { lawNoticesOpen } from "../../server/law-notices";
import { mailMode } from "../../server/mail";
import { pageLine, trackingOf, type Tracking } from "../../server/tracking";
import { HELP_COPY, STATUS_LABEL } from "../../lib/help";
import { LawNotices } from "./LawNotices";
import { SavedActions } from "./SavedActions";
import { SignInForm } from "./SignInForm";

import "../keel-question.css";
import "../keel-help.css";
import "../keel-account.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your saved reports", robots: { index: false } };

/** What the law content has done to one saved report: a notice, a quiet line, or a way to compare. */
function TrackNotice({ track, id }: { track: Tracking; id: string }) {
  if (track.status === "same") return <p className="keel-track-line">{track.line}</p>;
  if (track.status === "untracked") return <p className="keel-track-line">{track.line}</p>;
  return (
    <section className="keel-track" aria-labelledby={`track-${id}`}>
      <h3 id={`track-${id}`}>Our legal content changed since you saved this</h3>
      <p>{track.headline}</p>
      {track.rules.length > 0 && (
        <ul>
          {track.rules.map((r) => (
            <li key={r.ruleId}>{r.line}</li>
          ))}
        </ul>
      )}
      {track.sources.length > 0 && (
        <ul>
          {track.sources.map((x) => (
            <li key={x.id}>{x.line}</li>
          ))}
        </ul>
      )}
      {track.lawyerLine && <p>{track.lawyerLine}</p>}
      <p className="keel-track-note">Not legal advice. Check again to see today’s result.</p>
    </section>
  );
}

const day = (date: Date) => date.toISOString().slice(0, 10);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ link?: string; deleted?: string; notices?: string }>;
}) {
  const { link, deleted, notices } = await searchParams;
  const closed = mailMode() === "closed";
  const customer = closed ? undefined : await currentCustomer();
  const db = await database();
  const reports = customer ? await customerStore(db).reports(customer.id) : [];
  const help = helpStore(db);
  if (customer) await help.purgeExpiredFiles();
  const cases = customer ? await help.forCustomer(customer.id) : [];
  // What each report rests on, against today's legal content (T-051). Pure and quick: no reopening.
  const tracked: Tracking[] = reports.map((r) => trackingOf(r));
  const summary = pageLine(tracked);
  const noticesOn = customer ? await noticeStore(db).consent(customer.id) : false;
  // Someone who said yes can always say no, even if sending has since been switched off.
  const offerNotices = noticesOn || lawNoticesOpen();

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
            <p>
              <Link href="/account/tools">Your tools</Link>: the AI tools your company uses, each
              with its latest result.
            </p>
            {(notices === "on" || notices === "off") && (
              <p className="keel-account-card" role="status">
                {noticesOn ? "Email notices are on." : "Email notices are off."}
              </p>
            )}
            {reports.length === 0 ? (
              <p>
                You have no saved reports yet. Finish a check, then choose “Save to my account”.
              </p>
            ) : (
              <>
                {summary && <p className="keel-track-summary">{summary}</p>}
                <ul className="keel-saved-list">
                  {reports.map((r, i) => {
                    const track = tracked[i]!;
                    return (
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
                            again={track.status !== "same"}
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
                        <TrackNotice track={track} id={r.id} />
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            <section aria-labelledby="help-requests">
              <h2 id="help-requests">Your help requests</h2>
              {cases.length === 0 ? (
                <p className="keel-muted">{HELP_COPY.empty}</p>
              ) : (
                <ul className="keel-saved-list">
                  {cases.map((c) => (
                    <li key={c.id} className="keel-saved-item">
                      <Link href={`/account/help/${c.id}`}>
                        {c.tool}
                        {c.company ? ` at ${c.company}` : ""}: {c.documentType}
                      </Link>
                      <span>Status: {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {offerNotices && <LawNotices on={noticesOn} />}
            <div className="keel-saved-foot">
              <form action="/api/account/sign-out" method="post">
                <button type="submit" className="keel-btn keel-btn--secondary">
                  Sign out
                </button>
              </form>
              <details>
                <summary>Delete my account</summary>
                <p>
                  This deletes your email, every saved report, and every help request with its
                  messages and files. It cannot be undone.
                </p>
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
