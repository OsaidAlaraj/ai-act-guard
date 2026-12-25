import { customerStore } from "@aag/db";
import { fromThisSite, mayOpen } from "../../../../server/account-guard";
import { COOKIE, hashToken, newToken, SESSION_DAYS } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";
import { callerKey } from "../../../../server/limit";
import { readLimited } from "../../../../server/read-page";

const back = (path: string) =>
  new Response(null, { status: 303, headers: { location: path, "cache-control": "no-store" } });

/** Uses a sign-in link (sent by a button, so a mail scanner opening the link does not burn it). */
export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  if (!mayOpen(callerKey(request))) return new Response(null, { status: 429 });
  const body = await readLimited(request, 1_000);
  const token = new URLSearchParams(body ?? "").get("token") ?? "";
  const store = customerStore(await database());
  const customerId = token ? await store.useLink(hashToken(token)) : undefined;
  if (!customerId) return back("/account?link=expired");
  const session = newToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await store.startSession(customerId, hashToken(session), expires);
  const response = back("/account");
  response.headers.append(
    "set-cookie",
    `${COOKIE}=${session}; Path=/; HttpOnly; SameSite=Lax; Expires=${expires.toUTCString()}${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return response;
}
