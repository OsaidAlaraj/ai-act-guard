// The expert queue. Works on any Drizzle PostgreSQL database (PGlite here, Neon later).
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

const { cases, referenceAnswers, testCases, user } = schema;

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
    /** A changed answer replaces what the case was worked out from; its description is stale. */
    async update({ id, ...entry }: NewCase) {
      await db
        .update(cases)
        .set({ ...entry, description: null })
        .where(eq(cases.id, id));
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
    /** The queue with how many parts an expert has answered, and who answered last. */
    async listWithState() {
      const rows = await this.list();
      const answers = await db
        .select()
        .from(referenceAnswers)
        .orderBy(desc(referenceAnswers.updatedAt));
      return rows.map((row) => {
        const mine = answers.filter((a) => a.caseId === row.id);
        return {
          ...row,
          answers: mine.length,
          lastAnswerBy: mine[0]?.author ?? null,
          lastAnswerAt: mine[0]?.updatedAt ?? null,
        };
      });
    },
    /** The newest answers across all cases, for the overview. */
    recentAnswers: (limit: number) =>
      db.select().from(referenceAnswers).orderBy(desc(referenceAnswers.updatedAt)).limit(limit),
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

/** Experts are few and invited; the ceiling only stops a runaway. */
export const MAX_TEST_CASES = 200;

export function testCaseStore(db: Db) {
  return {
    list: () => db.select().from(testCases).orderBy(desc(testCases.updatedAt)),
    async get(id: string) {
      const [row] = await db.select().from(testCases).where(eq(testCases.id, id));
      return row;
    },
    /** False when a new case would pass the ceiling. */
    async save(data: typeof testCases.$inferInsert.data, author: string): Promise<boolean> {
      if (!(await this.get(data.id))) {
        const [row] = await db.select({ held: count() }).from(testCases);
        if (row!.held >= MAX_TEST_CASES) return false;
      }
      await db
        .insert(testCases)
        .values({ id: data.id, data, author })
        .onConflictDoUpdate({
          target: testCases.id,
          set: { data, author, updatedAt: new Date() },
        });
      return true;
    },
  };
}

/** The experts who have signed up. The invite list lives in the environment, not here. */
export function expertStore(db: Db) {
  return {
    list: () =>
      db
        .select({ id: user.id, name: user.name, email: user.email, createdAt: user.createdAt })
        .from(user)
        .orderBy(user.createdAt),
  };
}
