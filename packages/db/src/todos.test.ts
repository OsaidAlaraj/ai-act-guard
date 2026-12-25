import { describe, expect, it } from "vitest";
import type { TodoValues } from "@aag/engine";
import { customerStore, type NewSavedReport } from "./customers";
import { openLocalDb } from "./local";
import { todoStore } from "./todos";

const report = (id: string): NewSavedReport => ({
  id,
  company: "Northstar",
  tool: "Screener",
  applies: 3,
  cannotTell: 1,
  doesNotApply: 38,
  knowledgeVersion: "2026-11",
  input: "{}",
});
const touched: TodoValues = {
  owner: "Ada",
  due: "2026-03-01",
  status: "in-progress",
  note: "Ask the vendor",
};
const blank: TodoValues = { owner: null, due: null, status: "open", note: null };

async function setup() {
  const db = await openLocalDb();
  const customers = customerStore(db);
  const ada = (await customers.upsert("c1", "ada@example.test"))!;
  const bob = (await customers.upsert("c2", "bob@example.test"))!;
  await customers.saveReport(ada.id, report("r1"));
  await customers.saveReport(bob.id, report("r1"));
  return { db, customers, todos: todoStore(db), ada, bob };
}

describe("todoStore", () => {
  it("saves, reads back and updates one to-do of a held report", async () => {
    const { todos, ada } = await setup();
    expect(await todos.save(ada.id, "r1", "k1", touched)).toBe(true);
    const [one] = await todos.forReport(ada.id, "r1");
    expect(one).toMatchObject({ key: "k1", ...touched });
    expect(await todos.save(ada.id, "r1", "k1", { ...touched, status: "done", note: null })).toBe(
      true,
    );
    const all = await todos.forReport(ada.id, "r1");
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ status: "done", note: null, owner: "Ada" });
  });

  it("stamps the update time it is given", async () => {
    const { todos, ada } = await setup();
    const at = new Date("2026-05-05T10:00:00Z");
    await todos.save(ada.id, "r1", "k1", touched, at);
    expect((await todos.forReport(ada.id, "r1"))[0]!.updatedAt).toEqual(at);
  });

  it("removes the row when a to-do goes back to untouched", async () => {
    const { todos, ada } = await setup();
    await todos.save(ada.id, "r1", "k1", touched);
    await todos.save(ada.id, "r1", "k2", touched);
    expect(await todos.save(ada.id, "r1", "k1", blank)).toBe(true);
    expect((await todos.forReport(ada.id, "r1")).map((t) => t.key)).toEqual(["k2"]);
  });

  it("refuses a report the customer does not hold, and shows another customer nothing", async () => {
    const { todos, ada, bob } = await setup();
    // Must fire: Ada has no report "r9"; Bob's "r1" is not Ada's to write through Bob's id.
    expect(await todos.save(ada.id, "r9", "k1", touched)).toBe(false);
    expect(await todos.save("nobody", "r1", "k1", touched)).toBe(false);
    expect(await todos.forReport(ada.id, "r9")).toEqual([]);
    // Must not fire: each customer's own report with the same id works, and stays apart.
    expect(await todos.save(ada.id, "r1", "k1", touched)).toBe(true);
    expect(await todos.save(bob.id, "r1", "k1", { ...touched, owner: "Bob" })).toBe(true);
    expect((await todos.forReport(ada.id, "r1"))[0]!.owner).toBe("Ada");
    expect((await todos.forReport(bob.id, "r1"))[0]!.owner).toBe("Bob");
  });

  it("goes with the report, and with the account, and only those", async () => {
    const { todos, customers, ada, bob } = await setup();
    await customers.saveReport(ada.id, report("r2"));
    await todos.save(ada.id, "r1", "k1", touched);
    await todos.save(ada.id, "r2", "k1", touched);
    await todos.save(bob.id, "r1", "k1", touched);
    await customers.deleteReport(ada.id, "r1");
    expect(await todos.forReport(ada.id, "r1")).toEqual([]);
    expect(await todos.forReport(ada.id, "r2")).toHaveLength(1);
    expect(await todos.forReport(bob.id, "r1")).toHaveLength(1);
    await customers.deleteCustomer(ada.id);
    expect(await todos.forReport(ada.id, "r2")).toEqual([]);
    expect(await todos.forReport(bob.id, "r1")).toHaveLength(1);
  });

  it("keeps a to-do's notes when the same check is saved again", async () => {
    const { todos, customers, ada } = await setup();
    await todos.save(ada.id, "r1", "k1", touched);
    await customers.saveReport(ada.id, report("r1"));
    expect(await todos.forReport(ada.id, "r1")).toHaveLength(1);
  });
});

describe("report_todos table", () => {
  it("is migrated with these columns", async () => {
    const db = await openLocalDb();
    const found = await db.execute(
      "select column_name from information_schema.columns where table_name = 'report_todos'",
    );
    const names = (found.rows as { column_name: string }[]).map((r) => r.column_name).sort();
    expect(names).toEqual([
      "customer_id",
      "due",
      "note",
      "owner",
      "report_id",
      "status",
      "todo_key",
      "updated_at",
    ]);
  });
});
