// The expert queue. Works on any Drizzle PostgreSQL database (PGlite here, Neon later).
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

const { cases, referenceAnswers } = schema;

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;
export type NewCase = Omit<typeof cases.$inferInsert, "createdAt" | "description">;

/** Anyone can send a case, so the queue has a ceiling. */
export const MAX_CASES = 500;

export function caseStore(db: Db) {
  return {
    /** False when the queue is full. The same id is stored once. */
    async save(entry: NewCase): Promise<boolean> {
      if (await this.get(entry.id)) return true;
      const [row] = await db.select({ held: count() }).from(cases);
      if (row!.held >= MAX_CASES) return false;
      await db.insert(cases).values(entry).onConflictDoNothing();
      return true;
    },
    /** Lawyer cases first, then the newest. */
    list: () =>
      db
        .select()
        .from(cases)
        .orderBy(sql`case when ${cases.level} = 'lawyer' then 0 else 1 end`, desc(cases.createdAt)),
    async get(id: string) {
      const [row] = await db.select().from(cases).where(eq(cases.id, id));
      return row;
    },
    async describe(id: string, description: string) {
      await db.update(cases).set({ description }).where(eq(cases.id, id));
    },
    answers: (caseId: string) =>
      db.select().from(referenceAnswers).where(eq(referenceAnswers.caseId, caseId)),
    /** An empty answer removes the part's row. */
    async answer(caseId: string, part: string, answer: string, author: string) {
      const same = and(eq(referenceAnswers.caseId, caseId), eq(referenceAnswers.part, part));
      if (!answer) return void (await db.delete(referenceAnswers).where(same));
      await db
        .insert(referenceAnswers)
        .values({ caseId, part, answer, author })
        .onConflictDoUpdate({
          target: [referenceAnswers.caseId, referenceAnswers.part],
          set: { answer, author, updatedAt: new Date() },
        });
    },
  };
}
