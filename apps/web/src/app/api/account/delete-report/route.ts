import { customerStore } from "@aag/db";
import { currentCustomer } from "../../../../server/account";
import { fromThisSite, mayOpen } from "../../../../server/account-guard";
import { callerKey } from "../../../../server/limit";
import { readLimited } from "../../../../server/read-page";
import { database } from "../../../../server/expert";

export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  if (!mayOpen(callerKey(request))) return new Response(null, { status: 429 });
  const customer = await currentCustomer();
  // Without a session nothing is read at all.
  const id = customer
    ? (new URLSearchParams((await readLimited(request, 1_000)) ?? "").get("id") ?? "")
    : "";
  if (customer && id) await customerStore(await database()).deleteReport(customer.id, id);
  return new Response(null, { status: 303, headers: { location: "/account" } });
}
