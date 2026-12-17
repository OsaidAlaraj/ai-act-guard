import { describe, expect, it } from "vitest";
import { databaseKind, openDb } from "./open";

describe("which database opens", () => {
  it("uses Neon only when a URL is given", () => {
    expect(databaseKind({ url: "postgres://u:p@host/db" })).toBe("neon");
    expect(databaseKind({ url: "" })).toBe("local");
    expect(databaseKind({ url: "   " })).toBe("local");
    expect(databaseKind({})).toBe("local");
  });

  it("opens the local database, with its tables, when no URL is given", async () => {
    const db = await openDb({ url: "" });
    expect(await db.execute("select count(*)::int as n from cases")).toBeTruthy();
  });
});
