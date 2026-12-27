import { customerStore, helpStore } from "@aag/db";
import Link from "next/link";
import { COUNT_WORD } from "../../components/keel/verdict";
import { AuthWindow } from "../../components/app/AuthWindow";
import { currentCustomer } from "../../server/account";
import { database } from "../../server/expert";
import { mailMode } from "../../server/mail";
import { pageLine, trackingOf, type Tracking } from "../../server/tracking";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { AccountShell } from "./AccountShell";
import { SavedActions } from "./SavedActions";
import { SignInForm } from "./SignInForm";

import "../keel-question.css";
import "../keel-help.css";
import "../keel-account.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your saved reports", robots: { index: false } };

/** What the law content has done to one saved report: a notice, or a quiet line. */
function TrackNotice({ track, id }: { track: Tracking; id: string }) {
  if (track.status !== "affected") {
    return <p className="text-[13px] text-muted-foreground">{track.line}</p>;
  }
  const lines = [
    ...track.rules.map((r) => [r.ruleId, r.line] as const),
    ...track.sources.map((x) => [x.id, x.line] as const),
  ];
  return (
    <section
      className="flex flex-col gap-1 rounded-xl bg-[#fffaeb] p-4 text-sm"
      aria-labelledby={`track-${id}`}
    >
      <h3 id={`track-${id}`} className="font-medium text-[#b54708]">
        Our legal content changed since you saved this
      </h3>
      <p>{track.headline}</p>
      {lines.map(([key, line]) => (
        <p key={key}>{line}</p>
      ))}
      {track.lawyerLine && <p>{track.lawyerLine}</p>}
      <p>Not legal advice. Check again to see today’s result.</p>
    </section>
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
    return (
      <AuthWindow where="Your reports">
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
          {!closed && (
            <>
              <p>Enter your email and we send you a link to open your reports.</p>
              <SignInForm />
            </>
          )}
        </section>
      </AuthWindow>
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
    <AccountShell email={customer.email}>
      <div className="flex flex-col gap-1">
        <h1 className="text-[2rem] leading-tight">Your saved reports</h1>
        <p className="text-muted-foreground">
          Indicative assessments, not legal advice. AI-generated.
        </p>
      </div>
      {reports.length === 0 ? (
        <Card className="border-0 bg-muted px-6 py-10 text-center text-sm">
          <p>You have no saved reports yet. Finish a check, then choose “Save to my account”.</p>
          <p>
            <Link className="underline" href="/check">
              Check a tool
            </Link>
          </p>
        </Card>
      ) : (
        <>
          {summary && <p className="text-sm font-medium">{summary}</p>}
          <ul className="rise flex flex-col gap-3">
            {reports.map((r, i) => {
              const track = tracked[i]!;
              const name = `${r.tool}${r.company ? ` at ${r.company}` : ""}`;
              return (
                <li key={r.id}>
                  <Card className="gap-3 px-5 py-5 transition-colors duration-200 hover:border-foreground/25">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-[1.375rem]">{name}</h2>
                      <p className="text-sm text-muted-foreground">
                        {day(r.createdAt)} · {r.applies} {COUNT_WORD.applies} · {r.cannotTell}{" "}
                        {COUNT_WORD["cannot-tell"]} · {r.doesNotApply}{" "}
                        {COUNT_WORD["does-not-apply"]}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <SavedActions input={r.input} name={name} again={track.status !== "same"} />
                      <Button size="sm" variant="outline" asChild>
                        <Link
                          href={`/account/report/${encodeURIComponent(r.id)}`}
                          aria-label={`To-do tracker for ${r.tool}`}
                        >
                          To-do tracker
                        </Link>
                      </Button>
                      <form action="/api/account/delete-report" method="post">
                        <input type="hidden" name="id" value={r.id} />
                        <Button
                          type="submit"
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${r.tool}`}
                        >
                          Delete
                        </Button>
                      </form>
                    </div>
                    <TrackNotice track={track} id={r.id} />
                  </Card>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </AccountShell>
  );
}
