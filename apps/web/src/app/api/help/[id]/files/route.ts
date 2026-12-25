import { helpStore } from "@aag/db";
import { database } from "../../../../../server/expert";
import { ADD_STATUS, authorize, BYTES_BODY, type Params } from "../../../../../server/help-guard";
import {
  checkAttachment,
  decodeFileName,
  MAX_ATTACHMENT_BYTES,
  readBytesLimited,
} from "../../../../../server/help-file";
import { limits } from "../../../../../server/help";

/** One raw file per request; the name travels in `x-file-name`, percent-encoded. */
export async function POST(request: Request, { params }: Params) {
  const who = await authorize(request, "customer", BYTES_BODY);
  if ("response" in who) return who.response;
  if (!limits.uploads(who.customer.id)) return new Response(null, { status: 429 });
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_ATTACHMENT_BYTES)
    return Response.json({ reason: "too-large" }, { status: 413 });
  const bytes = await readBytesLimited(request, MAX_ATTACHMENT_BYTES);
  if (!bytes) return Response.json({ reason: "too-large" }, { status: 413 });
  const checked = checkAttachment(bytes, decodeFileName(request.headers.get("x-file-name")));
  if (!checked.ok) return Response.json({ reason: checked.reason }, { status: 422 });
  const { id } = await params;
  const out = await helpStore(await database()).addFileAsCustomer(who.customer.id, id, {
    name: checked.name,
    kind: checked.kind,
    data: bytes,
  });
  return out === "ok"
    ? Response.json({ ok: true }, { status: 201 })
    : Response.json({ reason: out }, { status: ADD_STATUS[out] });
}
