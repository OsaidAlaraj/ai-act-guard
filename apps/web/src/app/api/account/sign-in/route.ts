import { customerStore } from "@aag/db";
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
  const email = emailOf((JSON.parse(body) as { email?: unknown }).email);
  if (!email) return new Response(null, { status: 400 });
  if (!mayMail(request, email)) return new Response(null, { status: 429 });
  const customer = await customerStore(await database()).find(email);
  if (customer) await sendLink(customer.id, email);
  return Response.json({ sent: true });
}
