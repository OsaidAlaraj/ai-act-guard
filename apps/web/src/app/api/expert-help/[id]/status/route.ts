import { HELP_STATUSES, helpStore, type HelpStatus } from "@aag/db";
import { database } from "../../../../../server/expert";
import { authorize, fieldOf, JSON_BODY, type Params } from "../../../../../server/help-guard";
import { notifyCustomer } from "../../../../../server/help";
import { readLimited } from "../../../../../server/read-page";

/** Moves a case one step forward. Only staff can; a customer's call is refused before this. */
export async function POST(request: Request, { params }: Params) {
  const who = await authorize(request, "expert", JSON_BODY);
  if ("response" in who) return who.response;
  const next = fieldOf(await readLimited(request, 1_000), "status");
  if (!next || !(HELP_STATUSES as readonly string[]).includes(next)) {
    return new Response(null, { status: 400 });
  }
  const { id } = await params;
  const store = helpStore(await database());
  if (!(await store.setStatus(id, next as HelpStatus, who.expert.email))) {
    return new Response(null, { status: 409 });
  }
  if (next === "delivered") await notifyCustomer({ store, caseId: id });
  return new Response(null, { status: 204 });
}
