import { helpStore } from "@aag/db";
import { database } from "../../../../../../server/expert";
import { fileResponse } from "../../../../../../server/help-file";
import { authorize, type Params } from "../../../../../../server/help-guard";

export async function GET(request: Request, { params }: Params) {
  const who = await authorize(request, "expert", null, { reads: true });
  if ("response" in who) return who.response;
  const { id, fileId } = await params;
  const file = await helpStore(await database()).fileForExpert(id, fileId ?? "");
  return file ? fileResponse(file) : new Response(null, { status: 404 });
}
