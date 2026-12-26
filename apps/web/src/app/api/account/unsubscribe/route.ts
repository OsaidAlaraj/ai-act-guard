import { noticeStore } from "@aag/db";
import { fromThisSite, mayOpen } from "../../../../server/account-guard";
import { database } from "../../../../server/expert";
import { callerKey } from "../../../../server/limit";
import { readLimited } from "../../../../server/read-page";

/**
 * Turns law-change notices off from the link in a notice, with no sign-in. The button posts here,
 * so a mail scanner opening the link changes nothing. An unknown token gets the same answer.
 */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  if (!mayOpen(callerKey(request))) return new Response(null, { status: 429 });
  const body = await readLimited(request, 1_000);
  const token = new URLSearchParams(body ?? "").get("token") ?? "";
  await noticeStore(await database()).turnOffByToken(token);
  return new Response(null, {
    status: 303,
    headers: { location: "/account/unsubscribe?done=1", "cache-control": "no-store" },
  });
}
