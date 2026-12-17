// The database on this machine: PostgreSQL in-process (PGlite), kept in a folder.
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/** Found from where the process runs: the repo root in tests, apps/web for the app. */
export function migrations(): string {
  const found = ["packages/db/migrations", "../../packages/db/migrations"]
    .map((path) => resolve(/* turbopackIgnore: true */ process.cwd(), path))
    .find((path) => existsSync(path));
  if (!found) throw new Error("Database migrations not found");
  return found;
}

/** Opens (or creates) the database and brings it up to date. No folder means in memory. */
export async function openLocalDb(folder?: string) {
  if (folder) mkdirSync(folder, { recursive: true });
  const client = new PGlite(folder);
  const db = drizzle({ client, schema });
  await migrate(db, { migrationsFolder: migrations() });
  return db;
}
