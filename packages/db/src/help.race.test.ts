// The caps of a help case under parallel requests, on a real pooled PostgreSQL (what Neon is).
// Runs only when AAG_TEST_PG names a local PostgreSQL; never Neon: it refuses DATABASE_URL's value.
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { customerStore } from "./customers";
import { HELP_LIMITS, helpStore } from "./help";
import { openRemoteDb } from "./remote";

const url = process.env.AAG_TEST_PG;
const unsafe = !!url && url === process.env.DATABASE_URL;

describe.skipIf(!url || unsafe)("parallel requests on a pooled PostgreSQL", () => {
  it("never pass the cap of unfinished cases, over many runs", async () => {
    const db = await openRemoteDb(url!);
    const ada = (await customerStore(db).upsert("c1", "ada@example.test"))!;
    const store = helpStore(db);
    let worst = 0;
    for (let run = 0; run < 20; run++) {
      await db.execute(sql`truncate help_cases cascade`);
      const out = await Promise.all(
        Array.from({ length: 12 }, (_, i) =>
          store.open(ada.id, {
            id: `h${run}-${i}`,
            reportId: "r",
            company: "x",
            tool: "y",
            documentType: "d",
            note: "",
            input: "{}",
          }),
        ),
      );
      worst = Math.max(worst, out.filter((r) => r === "opened").length);
    }
    expect(worst).toBe(HELP_LIMITS.openCases);
  }, 120_000);
});
