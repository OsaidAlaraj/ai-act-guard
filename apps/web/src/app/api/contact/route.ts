import { messageStore } from "@aag/db";
import { after } from "next/server";
import { database } from "../../../server/expert";
import { callerKey, createLimiter } from "../../../server/limit";
import { notifyOwnerOfMessage } from "../../../server/notices";
import { readLimited } from "../../../server/read-page";

const MAX_BODY = 8_000;
/** Messages per caller and hour: a person writes once or twice, a script writes hundreds. */
const allow = createLimiter(5, 3_600_000);
const EMAIL = /^[^\s@]{1,100}@[^\s@]{1,100}\.[^\s@]{2,}$/;

const text = (value: unknown, max: number) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max
    ? value.trim()
    : undefined;

/** The contact form on the front page. The admin reads what arrives. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(body) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }
  // A person never sees this field, so a filled one is a script. It is told it worked.
  if (typeof data.website === "string" && data.website !== "") return Response.json({ ok: true });
  const entry = {
    name: text(data.name, 120),
    email: text(data.email, 200),
    kind: text(data.kind, 80) ?? "Not said",
    body: text(data.message, 3_000),
  };
  if (!entry.name || !entry.email || !EMAIL.test(entry.email) || !entry.body) {
    return Response.json(
      { problem: "Please fill in your name, a valid email and a message." },
      { status: 400 },
    );
  }
  if (!allow(callerKey(request))) return new Response(null, { status: 429 });
  const stored = await messageStore(await database()).add({
    name: entry.name,
    email: entry.email,
    kind: entry.kind,
    body: entry.body,
  });
  if (!stored) return new Response(null, { status: 503 });
  // After the answer, so sending mail neither delays it nor changes it.
  try {
    after(() => notifyOwnerOfMessage());
  } catch {
    // The message is stored; a notice that cannot be queued is not the visitor's problem.
  }
  return Response.json({ ok: true });
}
