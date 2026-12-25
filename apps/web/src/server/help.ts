// The server side of help cases: who is calling, the limits, and the mail about a reply.
import type { helpStore } from "@aag/db";
import { currentCustomer } from "./account";
import { siteUrl } from "./account-tokens";
import { currentExpert } from "./expert";
import { helpReplyMail } from "./help-request";
import { mayMailToday } from "./account-guard";
import { createLimiter } from "./limit";
import { sendMail, type Mail } from "./mail";

/** Reply mails per customer address an hour; they share only the site-wide daily allowance. */
export const createReplyLimiter = () => createLimiter(6, 3_600_000);
const replyMails = createReplyLimiter();

/** A message is 4,000 characters; four bytes each, and the JSON around it. */
export const MESSAGE_BYTES = 20_000;

/** Per signed-in person and hour (not per address on the network). */
export const limits = {
  requests: createLimiter(5, 3_600_000),
  messages: createLimiter(30, 3_600_000),
  uploads: createLimiter(20, 3_600_000),
  downloads: createLimiter(120, 3_600_000),
  expertMessages: createLimiter(120, 3_600_000),
  expertUploads: createLimiter(60, 3_600_000),
};

/**
 * A request from this site's own page: the browser says so, or (when it says nothing) the Origin,
 * when present, is this site. A request from another site, or a sibling subdomain, is refused.
 */
export function sameSiteOnly(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

/** The body is JSON, or raw bytes for an upload; anything else (a form, plain text) is refused. */
export const contentTypeIs = (request: Request, type: string) =>
  (request.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase() === type;

export const customer = currentCustomer;
export const expert = currentExpert;

type Store = ReturnType<typeof helpStore>;

/**
 * Tells the customer an expert replied: one mail per quiet period, never an error for the reply
 * (a failed or refused mail puts the claim back so the next reply tries again).
 */
export async function notifyCustomer(deps: {
  store: Store;
  caseId: string;
  send?: (mail: Mail) => Promise<boolean>;
  site?: string;
  now?: Date;
}): Promise<"sent" | "quiet" | "failed" | "none"> {
  try {
    const { store, caseId, send = sendMail, site = siteUrl(), now = new Date() } = deps;
    const address = await store.notifyAddress(caseId);
    if (!address) return "none";
    const previous = (await store.getForExpert(caseId))?.notifiedAt ?? null;
    if (!(await store.claimNotice(caseId, now))) return "quiet";
    let sent = false;
    try {
      sent = deps.send
        ? await send(helpReplyMail(address, site))
        : replyMails(address) && mayMailToday() && (await send(helpReplyMail(address, site)));
    } catch {
      sent = false;
    }
    if (!sent) {
      await store.releaseNotice(caseId, previous);
      return "failed";
    }
    return "sent";
  } catch {
    // The reply is already saved; a failed notice must not turn it into an error.
    return "failed";
  }
}
