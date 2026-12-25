import { customerStore } from "@aag/db";
import { fromThisSite } from "../../../../server/account-guard";
import { COOKIE, hashToken } from "../../../../server/account-tokens";
import { database } from "../../../../server/expert";

export async function POST(request: Request) {
  if (!fromThisSite(request)) return new Response(null, { status: 403 });
  const token = /(?:^|;\s*)keel_account=([^;]+)/.exec(request.headers.get("cookie") ?? "")?.[1];
  if (token) await customerStore(await database()).endSession(hashToken(token));
  return new Response(null, {
    status: 303,
    headers: {
      location: "/account",
      "set-cookie": `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    },
  });
}
