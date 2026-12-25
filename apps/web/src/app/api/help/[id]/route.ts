import { helpStore } from "@aag/db";
import { database } from "../../../../server/expert";
import { authorize, type Params } from "../../../../server/help-guard";

/** The customer withdraws a request: it goes with its messages and files. */
export async function DELETE(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", null);
  if ("response" in who) return who.response;
  const { id } = await params;
  const gone = await helpStore(await database()).withdraw(who.customer.id, id);
  return new Response(null, { status: gone ? 204 : 404 });
}
