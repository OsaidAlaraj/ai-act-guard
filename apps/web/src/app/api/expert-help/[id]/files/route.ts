import { helpStore } from "@aag/db";
import { database } from "../../../../../server/expert";
import { ADD_STATUS, authorize, BYTES_BODY, type Params } from "../../../../../server/help-guard";
import {
  checkAttachment,
  decodeFileName,
  MAX_ATTACHMENT_BYTES,
  readBytesLimited,
} from "../../../../../server/help-file";
import { limits, notifyCustomer } from "../../../../../server/help";

export async function POST(request: Request, { params }: Params) {
  const who = await authorize(request, "expert", BYTES_BODY);
  if ("response" in who) return who.response;
  if (!limits.expertUploads(who.expert.email)) return new Response(null, { status: 429 });
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_ATTACHMENT_BYTES)
    return Response.json({ reason: "too-large" }, { status: 413 });
  const bytes = await readBytesLimited(request, MAX_ATTACHMENT_BYTES);
  if (!bytes) return Response.json({ reason: "too-large" }, { status: 413 });
  const checked = checkAttachment(bytes, decodeFileName(request.headers.get("x-file-name")));
  if (!checked.ok) return Response.json({ reason: checked.reason }, { status: 422 });
  const { id } = await params;
  const store = helpStore(await database());
  const out = await store.addFileAsExpert(id, who.expert.email, {
    name: checked.name,
    kind: checked.kind,
    data: bytes,
  });
  if (out === "ok") await notifyCustomer({ store, caseId: id });
  return out === "ok"
    ? Response.json({ ok: true }, { status: 201 })
    : Response.json({ reason: out }, { status: ADD_STATUS[out] });
}
