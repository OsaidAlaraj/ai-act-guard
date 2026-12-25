import { describe, expect, it } from "vitest";
import { customerStore, MAX_SAVED_PER_CUSTOMER, type NewSavedReport } from "./customers";
import { openLocalDb } from "./local";

const report = (id: string): NewSavedReport => ({
  id,
  company: "Northstar",
  tool: "Screener",
  applies: 3,
  cannotTell: 1,
  doesNotApply: 38,
  knowledgeVersion: "2026-11",
  input: "{}",
  ruleSnapshot: "",
});
const later = (ms: number) => new Date(Date.now() + ms);

describe("customerStore", () => {
  it("keeps one account per address, whatever its case", async () => {
    const store = customerStore(await openLocalDb());
    const first = await store.upsert("c1", "Ada@Example.test");
    const again = await store.upsert("c2", "ada@example.test ");
    expect(again?.id).toBe(first?.id);
    expect(first?.verifiedAt).toBeNull();
  });

  it("saves a report once, and refuses a customer's 51st", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    expect(await store.saveReport(c.id, report("r1"))).toBe(true);
    expect(await store.saveReport(c.id, report("r1"))).toBe(true);
    expect(await store.reports(c.id)).toHaveLength(1);
    for (let i = 2; i <= MAX_SAVED_PER_CUSTOMER; i++) await store.saveReport(c.id, report(`r${i}`));
    expect(await store.saveReport(c.id, report("one-too-many"))).toBe(false);
    // A report already held can still be updated when the customer is full.
    expect(await store.saveReport(c.id, report("r1"))).toBe(true);
  });

  it("opens an account only through an unused, unexpired link, once", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    await store.addLink(c.id, "good", later(60_000));
    await store.addLink(c.id, "old", later(-1_000));
    expect(await store.useLink("old")).toBeUndefined();
    expect(await store.useLink("unknown")).toBeUndefined();
    expect(await store.useLink("good")).toBe(c.id);
    expect(await store.useLink("good")).toBeUndefined();
  });

  it("gives a session only to an address that opened its link", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    await store.startSession(c.id, "s-unverified", later(60_000));
    expect(await store.bySession("s-unverified")).toBeUndefined();
    await store.addLink(c.id, "l", later(60_000));
    await store.useLink("l");
    expect((await store.bySession("s-unverified"))?.email).toBe("a@example.test");
    await store.startSession(c.id, "s-old", later(-1_000));
    expect(await store.bySession("s-old")).toBeUndefined();
    await store.endSession("s-unverified");
    expect(await store.bySession("s-unverified")).toBeUndefined();
  });

  it("shows a customer only their own reports, and deleting the account removes everything", async () => {
    const store = customerStore(await openLocalDb());
    const a = (await store.upsert("a", "a@example.test"))!;
    const b = (await store.upsert("b", "b@example.test"))!;
    await store.saveReport(a.id, report("r1"));
    await store.saveReport(b.id, report("r2"));
    expect(await store.report(a.id, "r2")).toBeUndefined();
    await store.deleteReport(a.id, "r2");
    expect(await store.reports(b.id)).toHaveLength(1);
    await store.deleteReport(a.id, "r1");
    expect(await store.reports(a.id)).toHaveLength(0);
    await store.startSession(b.id, "s", later(60_000));
    await store.deleteCustomer(b.id);
    expect(await store.reports(b.id)).toHaveLength(0);
    expect(await store.upsert("b2", "b@example.test")).toMatchObject({ verifiedAt: null });
  });

  it("files a report saved with an address only when that address's link is opened", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    await store.addLink(c.id, "with-report", later(60_000), report("pending"));
    // Before the link is opened the account holds nothing, so nothing can be planted in it.
    expect(await store.reports(c.id)).toHaveLength(0);
    expect(await store.useLink("with-report")).toBe(c.id);
    expect((await store.reports(c.id)).map((r) => r.id)).toEqual(["pending"]);
    // A link that is old, used or unknown files nothing.
    await store.addLink(c.id, "old", later(-1_000), report("late"));
    expect(await store.useLink("old")).toBeUndefined();
    expect(await store.useLink("with-report")).toBeUndefined();
    expect(await store.reports(c.id)).toHaveLength(1);
  });

  it("keeps the snapshot and replaces it when the same check is saved again", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    await store.saveReport(c.id, { ...report("r1"), ruleSnapshot: '{"version":"2026.09"}' });
    expect((await store.report(c.id, "r1"))?.ruleSnapshot).toBe('{"version":"2026.09"}');
    await store.saveReport(c.id, { ...report("r1"), ruleSnapshot: '{"version":"2026.11"}' });
    expect((await store.report(c.id, "r1"))?.ruleSnapshot).toBe('{"version":"2026.11"}');
  });

  it("drops the old snapshot when the same check is saved again without one", async () => {
    const store = customerStore(await openLocalDb());
    const c = (await store.upsert("c1", "a@example.test"))!;
    await store.saveReport(c.id, { ...report("r1"), ruleSnapshot: '{"version":"2026.11"}' });
    const { ruleSnapshot: _none, ...older } = report("r1");
    await store.saveReport(c.id, older);
    expect((await store.report(c.id, "r1"))?.ruleSnapshot).toBe("");
  });

  it("migrates saved_reports with the snapshot column, empty for older rows", async () => {
    const db = await openLocalDb();
    const found = await db.execute(
      "select column_name, column_default, is_nullable from information_schema.columns where table_name = 'saved_reports' and column_name = 'rule_snapshot'",
    );
    expect(found.rows).toEqual([
      { column_name: "rule_snapshot", column_default: "''::text", is_nullable: "NO" },
    ]);
  });
});
