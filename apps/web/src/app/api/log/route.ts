import { logStore } from "@aag/db";
import { assessmentFrom } from "../../../server/assessments";
import { database } from "../../../server/expert";
import { callerKey, createLimiter } from "../../../server/limit";
import { readLimited } from "../../../server/read-page";

const MAX_BODY = 40_000;
/** New log rows per caller and hour, so one caller cannot fill the log. */
const allow = createLimiter(60, 3_600_000);
/** Every request reads the database, so replays of a held result are bounded too. */
const allowLookup = createLimiter(300, 3_600_000);

/** Writes a finished assessment to the log the experts read. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const entry = assessmentFrom(body);
  if (!entry) return new Response(null, { status: 400 });
  if (!allowLookup(callerKey(request))) return new Response(null, { status: 429 });
  const store = logStore(await database());
  // A result already held only has its count raised, so it does not use up the hour's allowance.
  if (await store.get(entry.id)) return Response.json({ logged: await store.record(entry) });
  if (!allow(callerKey(request))) return new Response(null, { status: 429 });
  const logged = await store.record(entry);
  return Response.json({ logged }, { status: logged ? 200 : 503 });
}
