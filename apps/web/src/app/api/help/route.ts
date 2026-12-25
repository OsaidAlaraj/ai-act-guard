import { helpStore } from "@aag/db";
import { randomUUID } from "node:crypto";
import { database } from "../../../server/expert";
import { authorize, JSON_BODY } from "../../../server/help-guard";
import { helpRequestFrom } from "../../../server/help-request";
import { limits } from "../../../server/help";
import { readLimited } from "../../../server/read-page";

const MAX_BODY = 50_000;

/** Opens a help case for the signed-in customer: a request only, nothing is ordered or paid. */
export async function POST(request: Request) {
  const who = await authorize(request, "customer", JSON_BODY);
  if ("response" in who) return who.response;
  if (!limits.requests(who.customer.id)) return new Response(null, { status: 429 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const asked = helpRequestFrom(body);
  if (!asked) return new Response(null, { status: 400 });
  const id = randomUUID();
  const out = await helpStore(await database()).open(who.customer.id, { id, ...asked });
  if (out === "too-many") return Response.json({ reason: "too-many" }, { status: 409 });
  if (out === "site-full") return Response.json({ reason: "site-full" }, { status: 503 });
  return Response.json({ id }, { status: 201 });
}
