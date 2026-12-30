import { customerStore, helpStore } from "@aag/db";
import Link from "next/link";
import { Empty, Figure } from "../../brightline/ui";
import { Icon } from "../../brightline/icons";
import { day } from "../../brightline/dates";
import { many } from "../../brightline/words";
import { currentCustomer } from "../../server/account";
import { database } from "../../server/expert";
import { mailMode } from "../../server/mail";
import { pageLine, trackingOf, type Tracking } from "../../server/tracking";
import { AccountAuth } from "./AccountAuth";
import { AccountShell } from "./AccountShell";
import { DeleteReport } from "./DeleteReport";
import { SavedActions } from "./SavedActions";
import { SignInForm } from "./SignInForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your saved reports", robots: { index: false } };

/** What the law content has done to one saved report: a notice, or a quiet line. */
function TrackNotice({ track, id }: { track: Tracking; id: string }) {
  if (track.status !== "affected") return <p className="hint">{track.line}</p>;
  const lines = [
    ...track.rules.map((r) => [r.ruleId, r.line] as const),
    ...track.sources.map((x) => [x.id, x.line] as const),
  ];
  return (
    <section className="alert-card" aria-labelledby={`track-${id}`}>
      <h3 id={`track-${id}`}>Our legal content changed since you saved this</h3>
      <p>{track.headline}</p>
      {lines.map(([key, line]) => (
        <p key={key}>{line}</p>
      ))}
      {track.lawyerLine && <p>{track.lawyerLine}</p>}
      <p>Not legal advice. Check again to see today’s result.</p>
    </section>
  );
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ link?: string; deleted?: string }>;
}) {
  const { link, deleted } = await searchParams;
  const closed = mailMode() === "closed";
  const customer = closed ? undefined : await currentCustomer();

  if (!customer) {
    return (
      <AccountAuth
        pick
        title="Your reports, your tools, one link."
        lead="We email you a link. No password. Indicative assessments, not legal advice. AI-generated."
      >
        {closed && <p className="notice-bar">Accounts are not open on this site yet.</p>}
        {deleted && (
          <p className="notice-bar auth-notice" role="status">
            Your account and its reports are deleted.
          </p>
        )}
        {link === "expired" && (
          <p className="notice-bar auth-notice" role="alert">
            That link has been used or has run out. Ask for a new one below.
          </p>
        )}
        {!closed && <SignInForm />}
        <p className="mini-links">
          <Link href="/check">Check a tool</Link>
          <Link href="/privacy">Privacy policy</Link>
        </p>
      </AccountAuth>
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
      lead={
        reports.length
          ? `${summary ?? `${many(reports.length, "saved report")}.`} Indicative assessments, not legal advice. AI-generated.`
          : "Indicative assessments, not legal advice. AI-generated."
      }
      side={
        <Link className="btn btn-main" href="/check">
          Check a tool
        </Link>
      }
    >
      {reports.length === 0 ? (
        <Empty title="Nothing saved yet" icon="report">
          <p>You have no saved reports yet. Finish a check, then choose “Save to my account”.</p>
          <Link className="btn btn-main" href="/check">
            Check a tool
          </Link>
        </Empty>
      ) : (
        <ol className="rrows">
          {reports.map((r, i) => {
            const track = tracked[i]!;
            const name = `${r.tool}${r.company ? ` at ${r.company}` : ""}`;
            return (
              <li className="rrow" key={r.id}>
                <Figure of={r} />
                <div className="rrow-head">
                  <h2>{name}</h2>
                  <p>Saved {day(r.createdAt)}</p>
                  {r.cannotTell > 0 && <p>{r.cannotTell} can’t be told yet</p>}
                </div>
                <div className="rrow-do">
                  <SavedActions input={r.input} name={name} again={track.status !== "same"} />
                  <Link
                    className="btn btn-quiet btn-small btn-icon"
                    href={`/account/report/${encodeURIComponent(r.id)}`}
                    data-tip="To-do tracker"
                    aria-label={`To-do tracker for ${r.tool}`}
                  >
                    <Icon name="list" />
                  </Link>
                  <DeleteReport id={r.id} tool={r.tool} />
                </div>
                <div className="rrow-note">
                  <TrackNotice track={track} id={r.id} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </AccountShell>
  );
}
