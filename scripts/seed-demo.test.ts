// The demo seed runs against an in-memory database only, never Neon (packages/db/CLAUDE.md).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findBannedWording } from "../packages/engine/src/index";
import { openLocalDb, schema, tableCounts } from "../packages/db/src/index";
import { assertEmpty, seedDemo, targetFrom } from "./seed-demo";

const NOW = new Date("2026-12-30T12:00:00Z");
let db: Awaited<ReturnType<typeof openLocalDb>>;

beforeAll(async () => {
  db = await openLocalDb();
}, 120_000);
afterAll(async () => {
  await db.$client.close();
});

describe("seedDemo", () => {
  it("fills an empty database with the planned rows", async () => {
    const { counts } = await seedDemo(db, NOW);
    expect(counts.customers).toBe(6);
    expect(counts.customer_tools).toBe(12);
    expect(counts.saved_reports).toBe(12);
    expect(counts.cases).toBe(5);
    // 12 saved reports, 3 of them unticked "keep a copy", plus 3 visitors who never saved.
    expect(counts.assessments).toBe(12);
    expect(counts.help_cases).toBe(6);
    expect(counts.staff).toBe(2);
    expect(counts.messages).toBe(3);
    expect(counts.report_todos).toBeGreaterThan(10);
    expect(counts.customer_links).toBe(0);
    expect(counts.account).toBe(0);
  }, 120_000);

  it("shows every verdict, several help states, case states and notice settings", async () => {
    const reports = await db.select().from(schema.savedReports);
    expect(reports.some((r) => r.applies > 0)).toBe(true);
    expect(reports.some((r) => r.doesNotApply > 0)).toBe(true);
    expect(reports.some((r) => r.cannotTell > 0)).toBe(true);
    const status = new Set((await db.select().from(schema.helpCases)).map((h) => h.status));
    expect(status).toEqual(new Set(["new", "accepted", "in-progress", "delivered"]));
    const todos = await db.select().from(schema.reportTodos);
    expect(new Set(todos.map((x) => x.status))).toEqual(new Set(["open", "in-progress", "done"]));
    const today = NOW.toISOString().slice(0, 10);
    expect(todos.some((x) => x.status !== "done" && x.due !== null && x.due < today)).toBe(true);
    const customers = await db.select().from(schema.customers);
    expect(customers.some((c) => c.lawNoticesAt)).toBe(true);
    expect(customers.some((c) => !c.lawNoticesAt)).toBe(true);
    const oldest = Math.min(...reports.map((r) => r.createdAt.getTime()));
    expect(NOW.getTime() - oldest).toBeGreaterThan(80 * 86_400_000);
  });

  it("writes no banned wording and no real-looking addresses", async () => {
    const texts = [
      ...(await db.select().from(schema.helpMessages)).map((m) => m.body),
      ...(await db.select().from(schema.helpCases)).map((h) => h.note),
      ...(await db.select().from(schema.customerTools)).map((x) => x.name),
    ];
    for (const text of texts) expect(findBannedWording(text)).toEqual([]);
    const emails = [
      ...(await db.select().from(schema.customers)).map((c) => c.email),
      ...(await db.select().from(schema.staff)).map((s) => s.email),
      ...(await db.select().from(schema.messages)).map((m) => m.email),
    ];
    for (const email of emails) expect(email).toMatch(/@([a-z-]+\.)*example\.test$/);
  });

  it("aborts on a database that already holds data, and changes nothing", async () => {
    const before = await tableCounts(db);
    await expect(seedDemo(db, NOW)).rejects.toThrow(/not empty/);
    expect(await tableCounts(db)).toEqual(before);
  });

  it("refuses a database holding even one customer", async () => {
    const other = await openLocalDb();
    await other.insert(schema.customers).values({ id: "c", email: "x@example.test" });
    await expect(assertEmpty(other)).rejects.toThrow(/customers/);
    await other.$client.close();
  }, 120_000);
});

describe("targetFrom", () => {
  const url = "postgres://demo.example.test/demo";
  it("returns the URL only with the confirmation", () => {
    expect(targetFrom({ DEMO_DATABASE_URL: url, CONFIRM_DEMO_SEED: "yes" })).toBe(url);
  });
  it("refuses without CONFIRM_DEMO_SEED=yes", () => {
    expect(() => targetFrom({ DEMO_DATABASE_URL: url })).toThrow(/CONFIRM_DEMO_SEED/);
    expect(() => targetFrom({ DEMO_DATABASE_URL: url, CONFIRM_DEMO_SEED: "true" })).toThrow();
  });
  it("refuses a missing URL", () => {
    expect(() => targetFrom({ CONFIRM_DEMO_SEED: "yes" })).toThrow(/DEMO_DATABASE_URL/);
    expect(() => targetFrom({ DEMO_DATABASE_URL: " ", CONFIRM_DEMO_SEED: "yes" })).toThrow();
  });
  it("refuses the same URL as DATABASE_URL", () => {
    expect(() =>
      targetFrom({ DEMO_DATABASE_URL: url, DATABASE_URL: url, CONFIRM_DEMO_SEED: "yes" }),
    ).toThrow(/same as DATABASE_URL/);
  });
});
