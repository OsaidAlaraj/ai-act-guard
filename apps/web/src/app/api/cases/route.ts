import { caseStore } from "@aag/db";
import { caseFrom, changedQuestions } from "../../../server/cases";
import { database } from "../../../server/expert";
import { callerKey, createLimiter } from "../../../server/limit";
import { readLimited } from "../../../server/read-page";
import { ANSWERED, CHANGED, CONTACT } from "../../expert/case-state";

const MAX_BODY = 40_000;
/** New cases per caller and hour, so one caller cannot fill the queue. */
const allow = createLimiter(30, 3_600_000);
/** Every request reads the database, so replays of a held case are bounded too. */
const allowLookup = createLimiter(300, 3_600_000);
/** Requests with an email, as few as contact messages: a person asks once or twice. */
const allowContact = createLimiter(5, 3_600_000);
const EMAIL = /^[^\s@]{1,100}@[^\s@]{1,100}\.[^\s@]{2,}$/;

/** The email sent with a request for an expert: undefined when none, null when it is not one. */
function emailIn(body: string): string | null | undefined {
  const { email } = JSON.parse(body) as { email?: unknown };
  if (email === undefined) return undefined;
  const text = typeof email === "string" ? email.trim() : "";
  return text.length <= 200 && EMAIL.test(text) ? text : null;
}

/** Only the person opens a case: the send button, or asking for an expert with their email. */
const sentByThePerson = (body: string, email: string | undefined) =>
  email !== undefined || (JSON.parse(body) as { send?: unknown }).send === true;

/** Puts an assessment that needs an expert into the queue, once the person sends it. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const entry = caseFrom(body);
  if (!entry) return new Response(null, { status: 400 });
  const email = emailIn(body);
  if (email === null) return new Response(null, { status: 400 });
  if (!allowLookup(callerKey(request))) return new Response(null, { status: 429 });
  const store = caseStore(await database());
  const held = await store.get(entry.id);
  // Unsent, or needing no expert: a request only brings a case that is already there up to date.
  if (!held && (entry.level === "automatic" || !sentByThePerson(body, email))) {
    return new Response(null, { status: 400 });
  }
  if (email && !allowContact(callerKey(request))) return new Response(null, { status: 429 });
  if (!held) {
    // A case already held costs nothing, so a reload does not use up the hour's allowance.
    if (!allow(callerKey(request))) return new Response(null, { status: 429 });
    if (!(await store.save(entry))) return Response.json({ saved: false }, { status: 503 });
  } else if (held.input !== entry.input) {
    const changed = changedQuestions(held.input, entry.input);
    await store.update(entry);
    if (changed.length) {
      await store.answer(entry.id, CHANGED, changed.join(" · ").slice(0, 2_000), "customer");
      // What was answered before the change needs another look.
      await store.answer(entry.id, ANSWERED, "", "customer");
    }
  }
  if (email) await store.answer(entry.id, CONTACT, email, "customer");
  return Response.json({ saved: true });
}
