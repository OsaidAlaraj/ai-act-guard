import { customerStore } from "@aag/db";
import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { sendLink } from "../../../../server/account";
import { fromThisSite, mayMail } from "../../../../server/account-guard";
import { emailOf } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";
import { readLimited } from "../../../../server/read-page";

/**
 * Sends a one-time sign-in link to any valid address, making its account on the first request.
 * Every address gets the same answer, so the page says nothing about who already had one.
 */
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
  // Found or made here, before the answer, so a new address and a known one take the same path.
  // (Nothing is made when the site is full; the answer stays the same.)
  const customer = await customerStore(await database()).upsert(randomUUID(), email);
  // Sent after the answer, so the time it takes says nothing either.
  if (customer) after(() => sendLink(customer.id, email));
  return Response.json({ sent: true });
}
