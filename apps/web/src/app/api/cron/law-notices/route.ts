import { createHash, timingSafeEqual } from "node:crypto";
import { database } from "../../../../server/expert";
import { MIN_SECRET, runLawNotices } from "../../../../server/law-notices";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const digest = (text: string) => createHash("sha256").update(text).digest();

/**
 * Sends the law-change notices that are due (T-058). Called daily by the host's scheduler with
 * `Authorization: Bearer $CRON_SECRET`; without that secret set, there is no such route.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < MIN_SECRET) return new Response(null, { status: 404 });
  const given = request.headers.get("authorization") ?? "";
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  return Response.json(await runLawNotices({ db: await database() }));
}
