// The caps of a help case under parallel requests, on a real pooled PostgreSQL (what Neon is).
// Runs only when AAG_TEST_PG names a PostgreSQL on this machine; never a remote one (Neon): the
// test truncates tables, so the address is checked, and the check is itself tested below.
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { customerStore } from "./customers";
import { HELP_LIMITS, helpStore } from "./help";
import { openRemoteDb } from "./remote";

/** True only for a database on this machine. */
export function onThisMachine(address: string | undefined): boolean {
  if (!address) return false;
  try {
    const parsed = new URL(address);
    // A query string can name another host for the driver (?host=…): none is accepted.
    if (parsed.search) return false;
    const host = parsed.hostname.replace(/^\[|\]$/g, "");
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

describe("the guard on the race test's database", () => {
  it("accepts an address on this machine and refuses every other, and anything unreadable", () => {
    expect(onThisMachine("postgres://u:p@localhost:5432/t")).toBe(true);
    expect(onThisMachine("postgres://u:p@127.0.0.1/t")).toBe(true);
    expect(onThisMachine("postgres://u:p@[::1]:5432/t")).toBe(true);
    expect(onThisMachine("postgres://u:p@ep-x.eu-central-1.aws.neon.tech/db")).toBe(false);
    expect(onThisMachine("postgres://u:p@localhost.evil.test/db")).toBe(false);
    expect(onThisMachine("postgres://u:p@localhost/db?host=remote.example.test")).toBe(false);
    expect(onThisMachine("not a url")).toBe(false);
    expect(onThisMachine(undefined)).toBe(false);
  });
});

const url = process.env.AAG_TEST_PG;
const allowed = onThisMachine(url) && url !== process.env.DATABASE_URL;

const newCase = (id: string) => ({
  id,
  reportId: "r",
  company: "x",
  tool: "y",
  documentType: "d",
  note: "",
  input: "{}",
});

describe.skipIf(!allowed)("parallel requests on a pooled PostgreSQL", () => {
  it("never pass a cap of cases, messages or files, over many runs", async () => {
    const db = await openRemoteDb(url!);
    const ada = (await customerStore(db).upsert("c1", "ada@example.test"))!;
    const store = helpStore(db, { ...HELP_LIMITS, customerMessages: 3, customerFiles: 3 });
    const worst = { open: 0, messages: 0, files: 0 };
    for (let run = 0; run < 15; run++) {
      await db.execute(sql`truncate help_cases cascade`);
      const opened = await Promise.all(
        Array.from({ length: 12 }, (_, i) => store.open(ada.id, newCase(`h${run}-${i}`))),
      );
      worst.open = Math.max(worst.open, opened.filter((r) => r === "opened").length);
      const id = (await store.forCustomer(ada.id))[0]!.id;
      const messages = await Promise.all(
        Array.from({ length: 12 }, (_, i) => store.addMessageAsCustomer(ada.id, id, `m${i}`)),
      );
      worst.messages = Math.max(worst.messages, messages.filter((r) => r === "ok").length);
      const files = await Promise.all(
        Array.from({ length: 12 }, () =>
          store.addFileAsCustomer(ada.id, id, {
            name: "a.pdf",
            kind: "pdf",
            data: Buffer.alloc(9),
          }),
        ),
      );
      worst.files = Math.max(worst.files, files.filter((r) => r === "ok").length);
    }
    expect(worst).toEqual({ open: HELP_LIMITS.openCases, messages: 3, files: 3 });
  }, 180_000);
});
