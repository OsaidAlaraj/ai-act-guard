import { caseStore } from "@aag/db";
import { caseFrom } from "../../../server/cases";
import { database } from "../../../server/expert";
import { readLimited } from "../../../server/read-page";

const MAX_BODY = 40_000;

/** Puts an assessment that needs an expert into the queue. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const entry = caseFrom(body);
  if (!entry) return new Response(null, { status: 400 });
  const saved = await caseStore(await database()).save(entry);
  return Response.json({ saved }, { status: saved ? 200 : 503 });
}
