"use server";

import { messageStore, MAX_IMAGE_BYTES, siteStore, staffStore, type Role } from "@aag/db";
import { revalidatePath } from "next/cache";
import { checkDoc, imagesIn, overlay } from "../../site/doc";
import { PAGES, type PageKey } from "../../site/defaults";
import { pictureType } from "../../site/image";
import { currentAdmin, database, expertSettings } from "../../server/expert";
import { sendInvite } from "../../server/invite";

async function admin() {
  const me = await currentAdmin();
  if (!me) throw new Error("Not signed in as an admin");
  return me;
}

const EMAIL = /^[^\s@]{1,100}@[^\s@]{1,100}\.[^\s@]{2,}$/;
const role = (value: FormDataEntryValue | null): Role => (value === "admin" ? "admin" : "expert");
const hostedAdmins = () => expertSettings()?.emails ?? [];

export interface InviteState {
  readonly problem?: string;
  /** Shown once, only when the mail could not be sent. Only a hash of it is kept. */
  readonly code?: string;
  /** The invitation went out by email. */
  readonly sent?: boolean;
  readonly email?: string;
  readonly role?: Role;
}

/** Adds a person (or re-invites them) and emails them the one-time code they sign up with. */
export async function invitePerson(_previous: InviteState, form: FormData): Promise<InviteState> {
  const me = await admin();
  const email = String(form.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!EMAIL.test(email) || email.length > 200) return { problem: "That is not an email address." };
  if (hostedAdmins().includes(email)) {
    return { problem: "That person is the owner, and already an admin." };
  }
  const result = await sendInvite(await database(), me.email, email, role(form.get("role")));
  revalidatePath("/expert", "layout");
  return result;
}

async function person(form: FormData) {
  const me = await admin();
  const email = String(form.get("email") ?? "").toLowerCase();
  // Nobody removes themselves or an admin set where the site is hosted, so it can never be left without one.
  if (email === me.email || hostedAdmins().includes(email)) throw new Error("That person stays");
  return email;
}

export async function changeRole(form: FormData) {
  const email = await person(form);
  await staffStore(await database()).setRole(email, role(form.get("role")));
  revalidatePath("/expert", "layout");
}

export async function removePerson(form: FormData) {
  const email = await person(form);
  await staffStore(await database()).remove(email);
  revalidatePath("/expert", "layout");
}

export async function setMessageStatus(form: FormData) {
  await admin();
  const status = String(form.get("status"));
  if (status !== "new" && status !== "read" && status !== "archived") throw new Error("Bad status");
  await messageStore(await database()).setStatus(String(form.get("id")), status);
  revalidatePath("/expert", "layout");
}

export async function deleteMessage(form: FormData) {
  await admin();
  await messageStore(await database()).remove(String(form.get("id")));
  revalidatePath("/expert", "layout");
}

/** The ticked messages; nothing ticked changes nothing. */
const ticked = (form: FormData) => form.getAll("id").map(String);

async function setMany(form: FormData, status: "read" | "archived") {
  await admin();
  const store = messageStore(await database());
  for (const id of ticked(form)) await store.setStatus(id, status);
  revalidatePath("/expert", "layout");
}

export async function readMessages(form: FormData) {
  await setMany(form, "read");
}

export async function archiveMessages(form: FormData) {
  await setMany(form, "archived");
}

export async function deleteMessages(form: FormData) {
  await admin();
  const store = messageStore(await database());
  for (const id of ticked(form)) await store.remove(id);
  revalidatePath("/expert", "layout");
}

const isPage = (page: string): page is PageKey => Object.hasOwn(PAGES, page);

export interface SaveState {
  readonly problem?: string;
  readonly saved?: boolean;
}

/** Saves a public page. The words are checked against the page's shape and its banned wording. */
export async function savePage(page: string, doc: unknown): Promise<SaveState> {
  const me = await admin();
  if (!isPage(page)) return { problem: "No such page." };
  const checked = checkDoc(PAGES[page], doc);
  if (checked.problem !== undefined) return { problem: checked.problem };
  const site = siteStore(await database());
  const held = new Set(await site.imageIds());
  const missing = imagesIn(checked.doc).find((id) => !held.has(id));
  if (missing) return { problem: "A picture on the page is no longer there. Upload it again." };
  const changed = await keep(site, page, me.email, checked.doc);
  await site.publish(page, checked.doc, me.email, "published", changed);
  revalidatePath("/expert/website");
  revalidatePath("/");
  revalidatePath("/privacy");
  revalidatePath("/terms");
  return { saved: true };
}

/** Where the version before the last change is kept, so it can be brought back. */
const before = (page: PageKey) => `${page}:before`;

/** Keeps the version being replaced, and names the parts of the page that `next` changes. */
async function keep(
  site: ReturnType<typeof siteStore>,
  page: PageKey,
  by: string,
  next?: unknown,
): Promise<string> {
  const current = (await site.page(page))?.doc ?? PAGES[page];
  await site.savePage(before(page), current, by);
  if (next === undefined) return "";
  const shown = (doc: unknown) => overlay(PAGES[page], doc) as Record<string, unknown>;
  const [was, will] = [shown(current), shown(next)];
  return Object.keys(will)
    .filter((part) => JSON.stringify(was[part]) !== JSON.stringify(will[part]))
    .join(", ");
}

/** Swaps the page with the version before the last change, so undoing twice redoes it. */
export async function undoPublish(page: string): Promise<SaveState> {
  const me = await admin();
  if (!isPage(page)) return { problem: "No such page." };
  const site = siteStore(await database());
  const earlier = await site.page(before(page));
  if (!earlier) return { problem: "There is no earlier version to go back to." };
  const changed = await keep(site, page, me.email, earlier.doc);
  await site.publish(page, earlier.doc, me.email, "undone", changed);
  revalidatePath("/expert/website");
  revalidatePath("/");
  revalidatePath("/privacy");
  revalidatePath("/terms");
  return { saved: true };
}

/** Puts a page back to the words it shipped with. */
export async function resetPage(page: string): Promise<SaveState> {
  const me = await admin();
  if (!isPage(page)) return { problem: "No such page." };
  const site = siteStore(await database());
  await keep(site, page, me.email);
  await site.resetPage(page, me.email);
  revalidatePath("/expert/website");
  revalidatePath("/");
  revalidatePath("/privacy");
  revalidatePath("/terms");
  return { saved: true };
}

/** Stores a picture for the public pages. The kind is read from its bytes, never from its name. */
export async function uploadImage(form: FormData): Promise<{ src?: string; problem?: string }> {
  const me = await admin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { problem: "Choose a picture first." };
  if (file.size > MAX_IMAGE_BYTES)
    return { problem: "The picture is over 1.5 MB. Make it smaller." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = pictureType(bytes);
  if (!mime) return { problem: "Use a PNG, JPEG, GIF or WebP picture." };
  const id = await siteStore(await database()).addImage(mime, bytes, me.email);
  if (!id) return { problem: "The picture library is full." };
  revalidatePath("/expert/website");
  return { src: `/media/${id}` };
}
