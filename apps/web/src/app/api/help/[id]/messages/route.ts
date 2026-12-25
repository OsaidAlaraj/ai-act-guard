import { helpStore } from "@aag/db";
import { database } from "../../../../../server/expert";
import {
  ADD_STATUS,
  authorize,
  fieldOf,
  JSON_BODY,
  type Params,
} from "../../../../../server/help-guard";
import { limits, MESSAGE_BYTES } from "../../../../../server/help";
import { readLimited } from "../../../../../server/read-page";

export async function GET(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", null, { reads: true });
  if ("response" in who) return who.response;
  const { id } = await params;
  const messages = await helpStore(await database()).messagesForCustomer(who.customer.id, id);
  return messages
    ? Response.json(messages, { headers: { "cache-control": "private, no-store" } })
    : new Response(null, { status: 404 });
}

export async function POST(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", JSON_BODY);
  if ("response" in who) return who.response;
  if (!limits.messages(who.customer.id)) return new Response(null, { status: 429 });
  const text = fieldOf(await readLimited(request, MESSAGE_BYTES), "body");
  if (text === undefined) return new Response(null, { status: 400 });
  const { id } = await params;
  const out = await helpStore(await database()).addMessageAsCustomer(who.customer.id, id, text);
  return new Response(null, { status: ADD_STATUS[out] });
}
