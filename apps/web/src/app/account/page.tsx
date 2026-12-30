import { customerStore, helpStore } from "@aag/db";
import Link from "next/link";
import { Auth } from "../../brightline/auth";
import { Icon } from "../../brightline/icons";
import { Figure, Empty } from "../../brightline/ui";
import { many } from "../../brightline/words";
import { currentCustomer } from "../../server/account";
import { database } from "../../server/expert";
import { mailMode } from "../../server/mail";
import { pageLine, trackingOf, type Tracking } from "../../server/tracking";
import { AccountShell } from "./AccountShell";
import { ReportActions } from "./SavedActions";
import { SignInForm } from "./SignInForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your saved reports", robots: { index: false } };

/** What the law content has done to one saved report: a notice, or a quiet line. */
function Changes({ track }: { track: Tracking }) {
  if (track.status !== "affected") return <p className="hint">{track.line}</p>;
  return (
    <details className="changes">
      <summary>{track.headline}</summary>
      {track.lawyerLine && (
        <p>
          <b>{track.lawyerLine}</b>
        </p>
      )}
      {track.rules.length > 0 && (
        <>
          <h4>Rules</h4>
          <ul>
            {track.rules.map((r) => (
              <li key={r.ruleId}>{r.line}</li>
            ))}
          </ul>
        </>
      )}
      {track.sources.length > 0 && (
        <>
          <h4>Articles</h4>
          <ul>
            {track.sources.map((x) => (
              <li key={x.id}>{x.line}</li>
            ))}
          </ul>
        </>
      )}
      <p className="hint">Not legal advice. Check again to see today’s result.</p>
    </details>
  );
}

const day = (date: Date) => date.toISOString().slice(0, 10);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ link?: string; deleted?: string }>;
}) {
  const { link, deleted } = await searchParams;
  const closed = mailMode() === "closed";
  const customer = closed ? undefined : await currentCustomer();

  if (!customer) {
    const notices = (
      <>
        {closed && <p className="notice-bar">Accounts are not open on this site yet.</p>}
        {deleted && (
          <p className="notice-bar" role="status">
            Your account and its reports are deleted.
          </p>
        )}
        {link === "expired" && (
          <p className="notice-bar" role="alert">
            That link has been used or has run out. Ask for a new one below.
          </p>
        )}
      </>
    );
    return (
      <Auth who="customer">
        {closed ? (
          <>
            <h1>Your reports, your tools, one link.</h1>
            <p className="lead">We email you a link. No password.</p>
            {notices}
          </>
        ) : (
          <SignInForm notices={notices} />
        )}
        <p className="auth-more">
          <Link href="/check">Check a tool</Link>
          <Link href="/privacy">Privacy policy</Link>
        </p>
      </Auth>
    );
  }

  const db = await database();
  // Expired help files are cleared whenever their owner comes by.
  await helpStore(db).purgeExpiredFiles();
  const reports = await customerStore(db).reports(customer.id);
  // What each report rests on, against today's legal content (T-051). Pure and quick: no reopening.
  const tracked: Tracking[] = reports.map((r) => trackingOf(r));
  const summary = pageLine(tracked);

  return (
    <AccountShell
      email={customer.email}
      title="Saved reports"
      lead={reports.length ? (summary ?? `${many(reports.length, "saved report")}.`) : undefined}
      side={
        <Link className="btn btn-main" href="/check">
          Check a tool
        </Link>
      }
    >
      {reports.length === 0 ? (
        <Empty title="Nothing saved yet">
          <p>You have no saved reports yet. Finish a check, then choose “Save to my account”.</p>
        </Empty>
      ) : (
        <ol className="rrows">
          {reports.map((r, i) => {
            const track = tracked[i]!;
            return (
              <li className="rrow" key={r.id}>
                <Figure of={r} />
                <div className="rrow-head">
                  <h2>{r.tool}</h2>
                  <p>
                    {r.company ? `${r.company}, ` : ""}saved {day(r.createdAt)}
                  </p>
                  {r.cannotTell > 0 && <p>{r.cannotTell} can’t be told yet</p>}
                </div>
                <div className="rrow-do">
                  <ReportActions
                    id={r.id}
                    input={r.input}
                    tool={r.tool}
                    again={track.status !== "same"}
                  />
                  <Link
                    className="btn btn-quiet btn-small btn-icon"
                    href={`/account/report/${encodeURIComponent(r.id)}`}
                    data-tip="To-do tracker"
                    aria-label={`To-do tracker for ${r.tool}`}
                  >
                    <Icon name="list" />
                  </Link>
                </div>
                <div className="rrow-note">
                  <Changes track={track} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </AccountShell>
  );
}
