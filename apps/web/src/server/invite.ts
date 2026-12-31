// Inviting a person to the expert area: issue the one-time code and mail it to them. The code is
// shown on screen only when the mail could not be sent, so nobody is locked out. It is never logged.
import { INVITE_DAYS, staffStore, type Db, type Role } from "@aag/db";
import { PRODUCT_NAME } from "../lib/brand";
import { siteUrl } from "./account-tokens";
import { inbox } from "./account-guard";
import { createLimiter } from "./limit";
import { sendMail, type Mail } from "./mail";

/** Invites per address and hour, and all invites in a day, so a hijacked admin cannot mail-bomb. */
const perAddress = createLimiter(3, 3_600_000);
const everyone = createLimiter(60, 86_400_000);
export const mayInvite = (email: string) => perAddress(inbox(email)) && everyone("all");

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** The invitation. The link is the button; the code is in the words, with the day it stops working. */
export function inviteMail(to: string, code: string, role: Role, site: string, until: Date): Mail {
  return {
    to,
    action: "Open expert sign-in",
    subject: `You have been invited to ${PRODUCT_NAME}`,
    text: [
      `You have been invited to review cases on ${PRODUCT_NAME}, as ${role === "admin" ? "an admin" : "an expert"}.`,
      `Open the expert sign-in page, choose “First time here”, and use your email, a password of at least 12 characters and this one-time code:`,
      code,
      `${site}/expert/sign-in`,
      `The code works once and stops working on ${day.format(until)}. If you were not expecting this, you can ignore this email.`,
    ].join("\n\n"),
  };
}

export interface InviteResult {
  readonly problem?: string;
  /** Set only when the mail could not be sent: the admin passes it on. */
  readonly code?: string;
  readonly sent?: boolean;
  readonly email?: string;
  readonly role?: Role;
}

export async function sendInvite(
  db: Db,
  by: string,
  email: string,
  role: Role,
  send: (mail: Mail) => Promise<boolean> = (mail) => sendMail(mail),
  now = new Date(),
): Promise<InviteResult> {
  if (!mayInvite(email)) {
    return { problem: "Too many invitations for this address or today. Try again later." };
  }
  const code = await staffStore(db).add(email, role, by, now);
  const until = new Date(now.getTime() + INVITE_DAYS * 86_400_000);
  const sent = await send(inviteMail(email, code, role, siteUrl(), until)).catch(() => false);
  return sent ? { sent: true, email, role } : { code, email, role };
}
