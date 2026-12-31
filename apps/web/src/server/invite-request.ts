// A request for an invite to the expert area: stored as a message, so it reaches the admins in the
// console. Nothing is mailed to the requester or to the admins by this.
import { messageStore, type Db } from "@aag/db";
import { inbox } from "./account-guard";
import { createLimiter } from "./limit";

/** The message kind the console files these under, apart from the contact form's. */
export const INVITE_KIND = "Invite request";

const perCaller = createLimiter(5, 3_600_000);
const perAddress = createLimiter(3, 3_600_000);
const everyone = createLimiter(100, 86_400_000);
export const mayRequestInvite = (caller: string, email: string) =>
  perCaller(caller) && perAddress(inbox(email)) && everyone("all");

const EMAIL = /^[^\s@]{1,100}@[^\s@]{1,100}\.[^\s@]{2,}$/;

/** The cleaned request, or nothing when the address is not one. */
export function cleanRequest(data: Record<string, unknown>) {
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const email = text(data.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return undefined;
  return { email, name: text(data.name, 120), note: text(data.note, 300) };
}

/** Stores it once: an address with an open request is not stored again. */
export async function storeRequest(db: Db, entry: NonNullable<ReturnType<typeof cleanRequest>>) {
  const store = messageStore(db);
  const open = (await store.list()).some(
    (m) =>
      m.kind === INVITE_KIND && m.status !== "archived" && m.email.toLowerCase() === entry.email,
  );
  if (open) return;
  await store.add({
    name: entry.name || entry.email,
    email: entry.email,
    kind: INVITE_KIND,
    body: entry.note || "(no note)",
  });
}
