// Staff, contact messages and the editable public pages.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { count, desc, eq } from "drizzle-orm";
import type { Db } from "./cases";
import * as schema from "./schema";

const { staff, messages, siteContent, siteImages, siteEdits } = schema;

export type SiteEditAction = "published" | "undone" | "reset" | "picture uploaded";

export type Role = "admin" | "expert";
export const INVITE_DAYS = 7;
const hash = (code: string) => createHash("sha256").update(code).digest("hex");

export function staffStore(db: Db) {
  return {
    list: () => db.select().from(staff).orderBy(staff.createdAt),
    async get(email: string) {
      const [row] = await db.select().from(staff).where(eq(staff.email, email.toLowerCase()));
      return row;
    },
    /** Adds the person, or changes their role and issues a new code. The code is shown once. */
    async add(email: string, role: Role, addedBy: string, now = new Date()) {
      const code = randomBytes(18).toString("base64url");
      const values = {
        email: email.toLowerCase(),
        role,
        addedBy,
        inviteHash: hash(code),
        inviteExpires: new Date(now.getTime() + INVITE_DAYS * 86_400_000),
      };
      await db
        .insert(staff)
        .values(values)
        .onConflictDoUpdate({
          target: staff.email,
          set: { role, inviteHash: values.inviteHash, inviteExpires: values.inviteExpires },
        });
      return code;
    },
    async setRole(email: string, role: Role) {
      await db.update(staff).set({ role }).where(eq(staff.email, email.toLowerCase()));
    },
    async remove(email: string) {
      await db.delete(staff).where(eq(staff.email, email.toLowerCase()));
    },
    /** True when the code is the one issued for this address and has not run out. */
    async accepts(email: string, code: string, now = new Date()) {
      const row = await this.get(email);
      if (!row?.inviteHash || !row.inviteExpires || row.inviteExpires <= now) return false;
      const given = Buffer.from(hash(code));
      const held = Buffer.from(row.inviteHash);
      return given.length === held.length && timingSafeEqual(given, held);
    },
  };
}

/** Anyone can write, so the inbox has a ceiling. */
export const MAX_MESSAGES = 2_000;

export function messageStore(db: Db) {
  return {
    /** False when the inbox is full. */
    async add(entry: { name: string; email: string; kind: string; body: string }) {
      const [row] = await db.select({ rows: count() }).from(messages);
      if (row!.rows >= MAX_MESSAGES) return false;
      await db.insert(messages).values({ id: randomBytes(9).toString("base64url"), ...entry });
      return true;
    },
    /** Newest first. */
    list: () => db.select().from(messages).orderBy(desc(messages.createdAt)),
    async setStatus(id: string, status: "new" | "read" | "archived") {
      await db.update(messages).set({ status }).where(eq(messages.id, id));
    },
    async remove(id: string) {
      await db.delete(messages).where(eq(messages.id, id));
    },
    async unread() {
      const [row] = await db
        .select({ rows: count() })
        .from(messages)
        .where(eq(messages.status, "new"));
      return row!.rows;
    },
  };
}

export const MAX_IMAGES = 60;
export const MAX_IMAGE_BYTES = 1_500_000;

export function siteStore(db: Db) {
  return {
    async page(page: string) {
      const [row] = await db.select().from(siteContent).where(eq(siteContent.page, page));
      return row;
    },
    async savePage(page: string, doc: unknown, by: string) {
      await db
        .insert(siteContent)
        .values({ page, doc, updatedBy: by })
        .onConflictDoUpdate({
          target: siteContent.page,
          set: { doc, updatedBy: by, updatedAt: new Date() },
        });
    },
    /** Saves the page and records who did it, together or not at all. */
    async publish(
      page: string,
      doc: unknown,
      by: string,
      action: SiteEditAction,
      detail: string,
    ): Promise<void> {
      await db.transaction(async (tx) => {
        await siteStore(tx as unknown as Db).savePage(page, doc, by);
        await tx.insert(siteEdits).values({ page, action, author: by, detail });
      });
    },
    async resetPage(page: string, by: string) {
      await db.transaction(async (tx) => {
        await tx.delete(siteContent).where(eq(siteContent.page, page));
        await tx.insert(siteEdits).values({ page, action: "reset", author: by });
      });
    },
    /** Newest first. */
    edits: (limit: number) => db.select().from(siteEdits).orderBy(desc(siteEdits.id)).limit(limit),
    /** The id is a hash of the bytes, so the same picture is stored once. False when full. */
    async addImage(mime: string, bytes: Buffer, by: string) {
      const id = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
      if (await this.image(id)) return id;
      const [row] = await db.select({ rows: count() }).from(siteImages);
      if (row!.rows >= MAX_IMAGES) return undefined;
      await db.transaction(async (tx) => {
        await tx
          .insert(siteImages)
          .values({ id, mime, bytes: bytes.length, data: bytes.toString("base64"), createdBy: by });
        await tx
          .insert(siteEdits)
          .values({ page: "", action: "picture uploaded", author: by, detail: id });
      });
      return id;
    },
    async image(id: string) {
      const [row] = await db.select().from(siteImages).where(eq(siteImages.id, id));
      return row;
    },
    async imageIds() {
      return (await db.select({ id: siteImages.id }).from(siteImages)).map((r) => r.id);
    },
  };
}
