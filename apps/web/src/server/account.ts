// Customer accounts: a saved-reports dashboard behind an emailed, one-time link.
import { customerStore, type NewSavedReport } from "@aag/db";
import { cookies } from "next/headers";
import { COOKIE, hashToken, LINK_MINUTES, linkFor, linkMail, newToken } from "./account-tokens";
import { database } from "./expert";
import { sendMail } from "./mail";

/** The signed-in, verified customer, or nothing. */
export async function currentCustomer() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return undefined;
  return customerStore(await database()).bySession(hashToken(token));
}

/** Sends a new sign-in link; false when the mail could not be sent. */
export async function sendLink(
  customerId: string,
  email: string,
  report?: NewSavedReport,
): Promise<boolean> {
  const token = newToken();
  await customerStore(await database()).addLink(
    customerId,
    hashToken(token),
    new Date(Date.now() + LINK_MINUTES * 60_000),
    report,
  );
  return sendMail(linkMail(email, linkFor(token)));
}
