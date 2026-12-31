import { database } from "../../../../server/expert";
import { cleanRequest, mayRequestInvite, storeRequest } from "../../../../server/invite-request";
import { callerKey } from "../../../../server/limit";
import { readLimited } from "../../../../server/read-page";

/**
 * "No code? Request an invite" on the expert sign-in page. Anyone may write, so it is the same
 * answer for every address (an expert, an invited person, a stranger) and for a script that fills
 * the hidden field. Only the admins see what is stored.
 */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await readLimited(request, 4_000);
  if (body === undefined) return new Response(null, { status: 413 });
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  const done = () => Response.json({ ok: true });
  if (typeof data.website === "string" && data.website !== "") return done();
  const entry = cleanRequest(data);
  if (!entry) return Response.json({ problem: "Enter a valid email address." }, { status: 400 });
  if (!mayRequestInvite(callerKey(request), entry.email))
    return new Response(null, { status: 429 });
  try {
    await storeRequest(await database(), entry);
  } catch {
    // A full inbox or a database hiccup looks the same to the person asking.
  }
  return done();
}
