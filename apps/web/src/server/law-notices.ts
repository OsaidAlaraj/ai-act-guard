// Emails a customer who asked for it when a change in our legal content touches a saved report
// (T-058). Run by a scheduled request after each deploy's content; safe to run any number of times.
import { PRODUCT_NAME } from "../lib/brand";
import { customerStore, noticeStore, type Db } from "@aag/db";
import { evaluateFullRules, snapshotOf, type Answers, type Lookup } from "@aag/engine";
import { createHash, randomUUID } from "node:crypto";
import { mayMailToday } from "./account-guard";
import { newToken, siteUrl } from "./account-tokens";
import { mailMode, sendMail, type Mail } from "./mail";
import { trackingOf } from "./tracking";

type Env = Record<string, string | undefined>;

/**
 * DRAFT, for a lawyer to check before real customers see it. Change the version with the words:
 * it is stored with each consent.
 */
export const LAW_CONSENT = {
  version: "draft-2026-12-26",
  label: `Email me when a change in ${PRODUCT_NAME}’s legal content touches one of my saved reports.`,
  note: "We use your email address for this notice only if you tick the box. You can turn it off here or with the link in any notice.",
} as const;

/** Mails in one run, and in any 24 hours; the free Brevo plan has 300 a day for everything. */
export const PER_RUN = 50;
export const PER_DAY = 100;
/** A run stops in time for the host's limit on one request; the next one carries on. */
const RUN_MS = 45_000;
export const MIN_SECRET = 16;

/** The box is offered only when a notice could really be sent. */
export const lawNoticesOpen = (env: Env = process.env) =>
  mailMode(env) !== "closed" && (env.CRON_SECRET ?? "").length >= MIN_SECRET;

type Row = Awaited<ReturnType<ReturnType<typeof customerStore>["reports"]>>[number];

/** One report in its present state: the same key until something it rests on changes again. */
function claimFor(customerId: string, row: Row, lookup: Lookup | undefined) {
  const { answers } = JSON.parse(row.input) as { answers: Answers };
  // The version string is left out: a new version that changes nothing here is not news.
  const state = snapshotOf(evaluateFullRules(answers), lookup, "");
  const key = createHash("sha256")
    .update(JSON.stringify([customerId, row.id, state]))
    .digest("hex");
  return { key: `law:${key}`, kind: "law", customerId };
}

/** The claims for this customer's touched reports, in a fixed order. */
async function touched(db: Db, customerId: string, lookup: Lookup | undefined) {
  const rows = await customerStore(db).reports(customerId);
  return rows
    .filter((row) => trackingOf(row, lookup).status === "affected")
    .map((row) => claimFor(customerId, row, lookup))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Turns notices on. Changes already shown on the account page are not mailed afterwards. */
export async function optIn(db: Db, customerId: string, lookup?: Lookup) {
  const store = noticeStore(db);
  await store.claim(await touched(db, customerId, lookup));
  await store.turnOn(customerId, LAW_CONSENT.version, newToken());
}

export function lawNoticeMail(to: string, count: number, site: string, token: string): Mail {
  return {
    to,
    action: "Open my account",
    subject: `A change in ${PRODUCT_NAME}’s legal content touches a saved report`,
    text: [
      `${PRODUCT_NAME}’s legal content has changed in a way that touches ${count} of your saved reports.`,
      "Open your account to see what changed and to check again:",
      "",
      `${site}/account`,
      "",
      "You get this email because you asked for these notices. To turn them off, open:",
      "",
      `${site}/account/unsubscribe?token=${encodeURIComponent(token)}`,
      "",
      `${PRODUCT_NAME} gives an indicative assessment, not legal advice.`,
    ].join("\n"),
  };
}

export interface RunResult {
  sent: number;
  failed: number;
  /** A limit stopped the run with people possibly still to write to. */
  capped: boolean;
}

export async function runLawNotices(deps: {
  db: Db;
  env?: Env;
  send?: (mail: Mail) => Promise<boolean>;
  lookup?: Lookup;
  now?: Date;
  perRun?: number;
  perDay?: number;
}): Promise<RunResult> {
  const { db, env = process.env, lookup, now = new Date() } = deps;
  const { perRun = PER_RUN, perDay = PER_DAY } = deps;
  const send = deps.send ?? ((mail: Mail) => sendMail(mail, env));
  const result: RunResult = { sent: 0, failed: 0, capped: false };
  // Closed: claim nothing, so the notices go out once sending works.
  if (!lawNoticesOpen(env)) return result;
  const store = noticeStore(db);
  const today = await store.countSince("law-mail", new Date(now.getTime() - 86_400_000));
  const started = Date.now();
  for (const person of await store.subscribers()) {
    // Out of time: stop before any claim, so nothing can be left claimed and unsent.
    if (Date.now() - started > RUN_MS) {
      result.capped = true;
      break;
    }
    try {
      const claims = await touched(db, person.id, lookup);
      if (claims.length === 0) continue;
      const attempts = result.sent + result.failed;
      const full = attempts >= perRun || today + result.sent >= perDay;
      if (full) {
        // Only worth reporting when there is something new for this person.
        const fresh = await store.claim(claims, now);
        await store.release(fresh);
        if (fresh.length === 0) continue;
        result.capped = true;
        break;
      }
      const mine = await store.claim(claims, now);
      if (mine.length === 0) continue;
      let sent = false;
      try {
        if (!mayMailToday()) {
          await store.release(mine);
          result.capped = true;
          break;
        }
        // The list was read when the run began; the box may have been unticked since.
        if (!(await store.consent(person.id))) {
          await store.release(mine);
          continue;
        }
        sent = await send(lawNoticeMail(person.email, mine.length, siteUrl(env), person.token));
      } catch {
        sent = false;
      }
      if (sent) {
        result.sent += 1;
        await store.claim(
          [{ key: `law-mail:${randomUUID()}`, kind: "law-mail", customerId: person.id }],
          now,
        );
      } else {
        result.failed += 1;
        await store.release(mine);
      }
    } catch {
      // One person's unreadable row must not stop everyone else's notice.
      result.failed += 1;
    }
  }
  return result;
}
