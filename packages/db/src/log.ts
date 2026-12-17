// The log of every finished assessment (not only those sent to an expert).
import { count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "./cases";
import * as schema from "./schema";

const { assessments } = schema;

export type NewAssessment = Omit<
  typeof assessments.$inferInsert,
  "createdAt" | "lastSeenAt" | "seen"
>;

/** Anyone can finish an assessment, so the log has a ceiling. */
export const MAX_LOG = 5_000;

export function logStore(db: Db) {
  return {
    /** False when the log is full. An assessment already held only has its count raised. */
    async record(entry: NewAssessment): Promise<boolean> {
      const held = await this.get(entry.id);
      if (held) {
        await db
          .update(assessments)
          // The same check with a changed answer keeps one row, showing how it stands now.
          .set({ ...entry, seen: sql`${assessments.seen} + 1`, lastSeenAt: new Date() })
          .where(eq(assessments.id, entry.id));
        return true;
      }
      const [row] = await db.select({ rows: count() }).from(assessments);
      if (row!.rows >= MAX_LOG) return false;
      await db.insert(assessments).values(entry).onConflictDoNothing();
      return true;
    },
    /** Newest first. */
    list: () => db.select().from(assessments).orderBy(desc(assessments.createdAt)),
    async get(id: string) {
      const [row] = await db.select().from(assessments).where(eq(assessments.id, id));
      return row;
    },
  };
}
