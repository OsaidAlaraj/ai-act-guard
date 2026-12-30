// Tells the site's owner that a contact message arrived. Nothing the visitor typed is in the mail.
import { PRODUCT_NAME } from "../lib/brand";
import { noticeStore, type Db } from "@aag/db";
import { mayMailToday } from "./account-guard";
import { emailOf, siteUrl } from "./account-tokens";
import { database } from "./expert";
import { mailMode, sendMail, type Mail } from "./mail";

type Env = Record<string, string | undefined>;

export const contactNoticeMail = (to: string, site: string): Mail => ({
  to,
  subject: `New message on ${PRODUCT_NAME}`,
  text: [
    "A new message arrived through the contact form. Read it in the console:",
    "",
    `${site}/expert/messages`,
    "",
    "At most one of these emails is sent an hour, so more messages may be waiting.",
  ].join("\n"),
});

/**
 * One mail per clock hour at most, held in the database so a flood of form posts over any number
 * of server instances still sends one. The address is AAG_NOTICE_EMAIL and only that: without it
 * nothing is sent. Never throws: the message is already stored.
 */
export async function notifyOwnerOfMessage(
  deps: {
    db?: Db;
    env?: Env;
    send?: (mail: Mail) => Promise<boolean>;
    now?: Date;
  } = {},
): Promise<"sent" | "quiet" | "failed" | "off"> {
  try {
    const { env = process.env, now = new Date() } = deps;
    const to = emailOf(env.AAG_NOTICE_EMAIL);
    if (!to || mailMode(env) === "closed") return "off";
    const store = noticeStore(deps.db ?? (await database()));
    const key = `contact:${now.toISOString().slice(0, 13)}`;
    if ((await store.claim([{ key, kind: "contact" }], now)).length === 0) return "quiet";
    let sent = false;
    try {
      const mail = contactNoticeMail(to, siteUrl(env));
      sent = mayMailToday() && (await (deps.send ?? ((m) => sendMail(m, env)))(mail));
    } catch {
      sent = false;
    }
    if (!sent) await store.release([key]);
    return sent ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
