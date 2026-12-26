// Who may be mailed about law changes, and which mails were already claimed.
import { randomUUID } from "node:crypto";
import { and, asc, count, eq, gt, inArray, isNotNull, sql } from "drizzle-orm";
import type { Db } from "./cases";
import * as schema from "./schema";

const { customers, mailNotices } = schema;

export interface NoticeClaim {
  key: string;
  kind: string;
  customerId?: string;
}

export function noticeStore(db: Db) {
  const off = { lawNoticesAt: null, lawNoticesVersion: null };
  return {
    /**
     * The keys that were free and are now this caller's. One statement, so of two callers with the
     * same keys (given in the same order) only one gets them.
     */
    async claim(claims: readonly NoticeClaim[], now = new Date()): Promise<string[]> {
      if (claims.length === 0) return [];
      const made = await db
        .insert(mailNotices)
        .values(claims.map((c) => ({ ...c, sentAt: now })))
        .onConflictDoNothing()
        .returning({ key: mailNotices.key });
      return made.map((row) => row.key);
    },
    /** Frees keys whose mail did not go, so a later run tries again. */
    async release(keys: readonly string[]) {
      if (keys.length) await db.delete(mailNotices).where(inArray(mailNotices.key, [...keys]));
    },
    async countSince(kind: string, since: Date) {
      const [row] = await db
        .select({ rows: count() })
        .from(mailNotices)
        .where(and(eq(mailNotices.kind, kind), gt(mailNotices.sentAt, since)));
      return row!.rows;
    },
    async consent(customerId: string): Promise<boolean> {
      const [row] = await db
        .select({ at: customers.lawNoticesAt })
        .from(customers)
        .where(eq(customers.id, customerId));
      return Boolean(row?.at);
    },
    /** `token` is kept only the first time, so the links in earlier mails keep working. */
    async turnOn(
      customerId: string,
      version: string,
      token: string = randomUUID(),
      now = new Date(),
    ) {
      await db
        .update(customers)
        .set({
          lawNoticesAt: now,
          lawNoticesVersion: version,
          unsubscribeToken: sql`coalesce(${customers.unsubscribeToken}, ${token})`,
        })
        .where(eq(customers.id, customerId));
    },
    async turnOff(customerId: string) {
      await db.update(customers).set(off).where(eq(customers.id, customerId));
    },
    async turnOffByToken(token: string) {
      if (token) await db.update(customers).set(off).where(eq(customers.unsubscribeToken, token));
    },
    /** Verified customers who asked for notices, with what a mail to them needs. */
    async subscribers() {
      const rows = await db
        .select({ id: customers.id, email: customers.email, token: customers.unsubscribeToken })
        .from(customers)
        .where(and(isNotNull(customers.lawNoticesAt), isNotNull(customers.verifiedAt)))
        .orderBy(asc(customers.id));
      return rows.map((row) => ({ ...row, token: row.token ?? "" }));
    },
  };
}
