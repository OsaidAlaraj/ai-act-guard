import { customerStore } from "@aag/db";
import { after } from "next/server";
import { sendLink } from "../../../../server/account";
import { fromThisSite, mayMail } from "../../../../server/account-guard";
import { emailOf } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";
import { readLimited } from "../../../../server/read-page";

/** Sends a sign-in link to an address that has an account. The answer never says whether it has. */
export async function POST(request: Request) {
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if (!fromThisSite(request) || !json) return new Response(null, { status: 403 });
  if (mailMode() === "closed") return new Response(null, { status: 404 });
  const body = await readLimited(request, 1_000);
  if (body === undefined) return new Response(null, { status: 413 });
  let typed: unknown;
  try {
    typed = (JSON.parse(body) as { email?: unknown }).email;
  } catch {
    return new Response(null, { status: 400 });
  }
  const email = emailOf(typed);
  if (!email) return new Response(null, { status: 400 });
  if (!mayMail(request, email)) return new Response(null, { status: 429 });
  const customer = await customerStore(await database()).find(email);
  // Sent after the answer, so how long the answer takes does not tell who has an account.
  if (customer) after(() => sendLink(customer.id, email));
  return Response.json({ sent: true });
}
