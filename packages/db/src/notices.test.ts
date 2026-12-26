import { describe, expect, it } from "vitest";
import { customerStore } from "./customers";
import { openLocalDb } from "./local";
import { noticeStore } from "./notices";

describe("the mail ledger", () => {
  it("gives each key to one claimer, until it is released", async () => {
    const store = noticeStore(await openLocalDb());
    const two = [
      { key: "a", kind: "law" },
      { key: "b", kind: "law" },
    ];
    expect((await store.claim(two)).sort()).toEqual(["a", "b"]);
    expect(await store.claim(two)).toEqual([]);
    await store.release(["a"]);
    expect(await store.claim(two)).toEqual(["a"]);
    expect(await store.claim([])).toEqual([]);
    expect(await store.countSince("law", new Date(Date.now() - 60_000))).toBe(2);
    expect(await store.countSince("law", new Date(Date.now() + 60_000))).toBe(0);
    expect(await store.countSince("contact", new Date(0))).toBe(0);
  });
});

describe("consent to law notices", () => {
  it("is off until given, and ends by account or by link", async () => {
    const db = await openLocalDb();
    const customers = customerStore(db);
    const store = noticeStore(db);
    await customers.upsert("c1", "ada@example.test");
    expect(await store.consent("c1")).toBe(false);
    expect(await store.subscribers()).toEqual([]);

    await store.turnOn("c1", "draft-1", "token-1");
    // A customer who never proved the address is not written to.
    expect(await store.subscribers()).toEqual([]);
    await customers.addLink("c1", "hash", new Date(Date.now() + 60_000));
    await customers.useLink("hash");
    // Turning it on again keeps the first token, so links in old mails keep working.
    await store.turnOn("c1", "draft-1", "token-2");
    expect(await store.subscribers()).toEqual([
      { id: "c1", email: "ada@example.test", token: "token-1" },
    ]);

    await store.turnOffByToken("wrong");
    await store.turnOffByToken("");
    expect(await store.consent("c1")).toBe(true);
    await store.turnOffByToken("token-1");
    expect(await store.consent("c1")).toBe(false);
    await store.turnOn("c1", "draft-1", "token-3");
    await store.turnOff("c1");
    expect(await store.subscribers()).toEqual([]);
  });

  it("takes a customer's ledger rows with the account", async () => {
    const db = await openLocalDb();
    const customers = customerStore(db);
    const store = noticeStore(db);
    await customers.upsert("c1", "ada@example.test");
    await store.claim([{ key: "k", kind: "law", customerId: "c1" }]);
    await customers.deleteCustomer("c1");
    expect(await store.countSince("law", new Date(0))).toBe(0);
  });
});

describe("the 0009 migration", () => {
  it("adds only new tables and nullable customer columns", async () => {
    const db = await openLocalDb();
    const columns = async (table: string) => {
      const found = await db.execute(
        `select column_name, is_nullable from information_schema.columns where table_name = '${table}' order by ordinal_position`,
      );
      return (found.rows as { column_name: string; is_nullable: string }[]).map(
        (c) => `${c.column_name}${c.is_nullable === "YES" ? "?" : ""}`,
      );
    };
    expect(await columns("mail_notices")).toEqual(["key", "kind", "customer_id?", "sent_at"]);
    expect(await columns("site_edits")).toEqual([
      "id",
      "created_at",
      "page",
      "action",
      "author",
      "detail",
    ]);
    expect((await columns("customers")).slice(-3)).toEqual([
      "law_notices_at?",
      "law_notices_version?",
      "unsubscribe_token?",
    ]);
  });
});
