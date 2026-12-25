import { customerStore, MAX_SAVED_PER_CUSTOMER } from "@aag/db";
import { randomUUID } from "node:crypto";
import { currentCustomer, sendLink } from "../../../../server/account";
import { fromThisSite, mayMail } from "../../../../server/account-guard";
import { emailOf } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";
import { mailMode } from "../../../../server/mail";
import { readLimited } from "../../../../server/read-page";
import { savedReportFrom } from "../../../../server/saved-report";
import { toolForReport } from "../../../../server/tools";

const MAX_BODY = 45_000;

/** The tool id sent with a save, undefined when none; the body was already read as JSON. */
function toolIdIn(body: string): unknown {
  try {
    return (JSON.parse(body) as { toolId?: unknown }).toolId;
  } catch {
    return undefined;
  }
}

/**
 * Saves a finished report. A signed-in customer saves to their own account. Anyone else gives an
 * address: a sign-in link is sent there with the report in it; the report joins the account only
 * when the link is opened, so a typed address gives no one access to anything.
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
    // The tool this check belongs to: the one chosen (it must be this customer's), else by name.
    // Full: refused before anything is made for it, so a refused save leaves no empty tool.
    const held = await store.reports(signedIn.id);
    if (held.length >= MAX_SAVED_PER_CUSTOMER && !held.some((r) => r.id === report.id)) {
      return Response.json({ saved: false, reason: "full" }, { status: 409 });
    }
    const chosen = toolIdIn(body);
    const placed = await toolForReport(store, signedIn.id, report, chosen);
    if ("notFound" in placed) return new Response(null, { status: 404 });
    if (!(await store.saveReport(signedIn.id, report, placed.toolId))) {
      return Response.json({ saved: false, reason: "full" }, { status: 409 });
    }
    return Response.json({
      saved: true,
      emailed: false,
      signedIn: true,
      toolId: placed.toolId ?? null,
    });
  }

  let sent: unknown;
  try {
    sent = (JSON.parse(body) as { email?: unknown }).email;
  } catch {
    return new Response(null, { status: 400 });
  }
  const email = emailOf(sent);
  if (!email) return new Response(null, { status: 400 });
  if (!mayMail(request, email)) return new Response(null, { status: 429 });
  const customer = await store.upsert(randomUUID(), email);
  if (!customer) return Response.json({ saved: false }, { status: 503 });
  // Nothing is put into the account yet: the report waits in the link and joins it when the
  // link is opened, so a typed address cannot add to, or fill, someone else's account. The
  // answer is the same whether the address is new or known.
  return Response.json({ saved: true, emailed: await sendLink(customer.id, email, report) });
}
