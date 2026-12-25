import { helpStore } from "@aag/db";
import { database } from "../../../../../../server/expert";
import { fileResponse } from "../../../../../../server/help-file";
import { authorize, type Params } from "../../../../../../server/help-guard";
import { limits } from "../../../../../../server/help";

export async function GET(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", null, { reads: true });
  if ("response" in who) return who.response;
  if (!limits.downloads(who.customer.id)) return new Response(null, { status: 429 });
  const { id, fileId } = await params;
  const file = await helpStore(await database()).fileForCustomer(who.customer.id, id, fileId ?? "");
  return file ? fileResponse(file) : new Response(null, { status: 404 });
}

/** A customer deletes a file they uploaded themselves. */
export async function DELETE(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", null);
  if ("response" in who) return who.response;
  const { id, fileId } = await params;
  const gone = await helpStore(await database()).deleteFileAsCustomer(
    who.customer.id,
    id,
    fileId ?? "",
  );
  return new Response(null, { status: gone ? 204 : 404 });
}
