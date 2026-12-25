import { customerStore } from "@aag/db";
import { randomUUID } from "node:crypto";
import { currentCustomer, sendLink } from "../../../../server/account";
import { fromThisSite, mayMail } from "../../../../server/account-guard";
import { emailOf } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";
import { readLimited } from "../../../../server/read-page";
import { savedReportFrom } from "../../../../server/saved-report";

const MAX_BODY = 45_000;

/**
 * Saves a finished report. A signed-in customer saves to their own account. Anyone else gives an
 * address: the report is kept for it and a sign-in link is sent there; nothing is shown until
 * the link is opened, so a typed address gives no one access to it.
 */
export async function POST(request: Request) {
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if (!fromThisSite(request) || !json) return new Response(null, { status: 403 });
  if (mailMode() === "closed") return new Response(null, { status: 404 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const report = savedReportFrom(body);
  if (!report) return new Response(null, { status: 400 });
  const store = customerStore(await database());

  const signedIn = await currentCustomer();
  if (signedIn) {
    if (!(await store.saveReport(signedIn.id, report))) {
      return Response.json({ saved: false, reason: "full" }, { status: 409 });
    }
    return Response.json({ saved: true, emailed: false });
  }

  const email = emailOf((JSON.parse(body) as { email?: unknown }).email);
  if (!email) return new Response(null, { status: 400 });
  if (!mayMail(request, email)) return new Response(null, { status: 429 });
  const customer = await store.upsert(randomUUID(), email);
  if (!customer) return Response.json({ saved: false }, { status: 503 });
  if (!(await store.saveReport(customer.id, report))) {
    return Response.json({ saved: false, reason: "full" }, { status: 409 });
  }
  // The same answer whether the address is new or known.
  return Response.json({ saved: true, emailed: await sendLink(customer.id, email) });
}
