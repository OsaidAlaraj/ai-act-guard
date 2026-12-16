// The database on Neon (PostgreSQL over the network), used when DATABASE_URL is set.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { migrations } from "./local";
import * as schema from "./schema";

/** Opens the pooled connection and brings the tables up to date, the same as the local database. */
export async function openRemoteDb(url: string) {
  const db = drizzle({ client: new Pool({ connectionString: url, max: 5 }), schema });
  await migrate(db, { migrationsFolder: migrations() });
  return db;
}
