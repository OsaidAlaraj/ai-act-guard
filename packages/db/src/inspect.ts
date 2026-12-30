// Read-only helpers for one-off scripts: a connection that does not migrate, and row counts.
import { getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { Db } from "./cases";
import * as schema from "./schema";

/** Opens a connection and changes nothing: the tables must already exist (migrations are run on purpose). */
export function connectRemoteDb(url: string) {
  const pool = new Pool({ connectionString: url, max: 2 });
  return { db: drizzle({ client: pool, schema }) as unknown as Db, close: () => pool.end() };
}

/** Rows per table, for every table of the schema (taken from the schema, never a typed list). */
export async function tableCounts(db: Db): Promise<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const table of (Object.values(schema) as unknown[]).filter((t): t is PgTable =>
    is(t, PgTable),
  )) {
    const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(table);
    counts[getTableName(table)] = row!.n;
  }
  return counts;
}
