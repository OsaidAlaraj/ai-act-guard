import { helpStore } from "@aag/db";
import { database } from "../../../../../server/expert";
import {
  ADD_STATUS,
  authorize,
  fieldOf,
  JSON_BODY,
  type Params,
} from "../../../../../server/help-guard";
import { limits, MESSAGE_BYTES, notifyCustomer } from "../../../../../server/help";
import { readLimited } from "../../../../../server/read-page";

/** A staff member replies in a case; the customer is told by mail that there is a reply. */
export async function POST(request: Request, { params }: Params) {
  const who = await authorize(request, "expert", JSON_BODY);
  if ("response" in who) return who.response;
  if (!limits.expertMessages(who.expert.email)) return new Response(null, { status: 429 });
  const text = fieldOf(await readLimited(request, MESSAGE_BYTES), "body");
  if (text === undefined) return new Response(null, { status: 400 });
  const { id } = await params;
  const store = helpStore(await database());
  const out = await store.addMessageAsExpert(id, who.expert.email, text);
  if (out === "ok") await notifyCustomer({ store, caseId: id });
  return new Response(null, { status: ADD_STATUS[out] });
}
