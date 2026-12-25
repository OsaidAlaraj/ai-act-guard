import { describe, expect, it } from "vitest";
import { customerStore, MAX_TOOLS_PER_CUSTOMER, type NewSavedReport } from "./customers";
import { openLocalDb } from "./local";

const report = (id: string, tool = "Screener"): NewSavedReport => ({
  id,
  company: "Northstar",
  tool,
  applies: 1,
  cannotTell: 0,
  doesNotApply: 41,
  knowledgeVersion: "2026-11",
  input: "{}",
});

async function two() {
  const store = customerStore(await openLocalDb());
  const a = (await store.upsert("a", "a@example.test"))!;
  const b = (await store.upsert("b", "b@example.test"))!;
  return { store, a, b };
}

describe("tools", () => {
  it("keeps tools per account, and one account never reads or changes another's", async () => {
    const { store, a, b } = await two();
    const made = (await store.addTool(a.id, "t1", "Screener", "https://example.test"))!;
    expect(made).toMatchObject({ id: "t1", name: "Screener", source: "https://example.test" });
    expect(await store.tools(a.id)).toHaveLength(1);
    expect(await store.tools(b.id)).toEqual([]);
    expect(await store.tool(b.id, "t1")).toBeUndefined();
    expect(await store.tool(a.id, "t1")).toBeDefined();
    // Another account's rename and remove touch nothing, and say so.
    expect(await store.renameTool(b.id, "t1", "Stolen", "")).toBe(false);
    expect(await store.removeTool(b.id, "t1")).toBe(false);
    expect((await store.tool(a.id, "t1"))?.name).toBe("Screener");
    expect(await store.renameTool(a.id, "t1", "Ranker", "A description")).toBe(true);
    expect(await store.tool(a.id, "t1")).toMatchObject({ name: "Ranker", source: "A description" });
  });

  it("holds at most 25 tools per account, and the cap is per account", async () => {
    const { store, a, b } = await two();
    for (let i = 1; i <= MAX_TOOLS_PER_CUSTOMER; i++) {
      expect(await store.addTool(a.id, `t${i}`, `Tool ${i}`, "")).toBeDefined();
    }
    expect(await store.addTool(a.id, "extra", "One too many", "")).toBeUndefined();
    expect(await store.tools(a.id)).toHaveLength(MAX_TOOLS_PER_CUSTOMER);
    expect(await store.addTool(b.id, "b1", "Other account", "")).toBeDefined();
    // Removing one frees a place.
    expect(await store.removeTool(a.id, "t1")).toBe(true);
    expect(await store.addTool(a.id, "extra", "Now fits", "")).toBeDefined();
  });

  it("files a report under a tool of the same account only", async () => {
    const { store, a, b } = await two();
    await store.addTool(a.id, "ta", "A tool", "");
    await store.addTool(b.id, "tb", "B tool", "");
    expect(await store.saveReport(a.id, report("r1"), "ta")).toBe(true);
    expect((await store.report(a.id, "r1"))?.toolId).toBe("ta");
    // The other account's tool id is refused, and nothing is saved or moved.
    expect(await store.saveReport(a.id, report("r2"), "tb")).toBe(false);
    expect(await store.report(a.id, "r2")).toBeUndefined();
    expect(await store.saveReport(a.id, report("r1"), "tb")).toBe(false);
    expect((await store.report(a.id, "r1"))?.toolId).toBe("ta");
    // Without a tool the report is simply not in one.
    expect(await store.saveReport(a.id, report("r3"))).toBe(true);
    expect((await store.report(a.id, "r3"))?.toolId).toBeNull();
  });

  it("keeps a report's tool when the same check is saved again without one", async () => {
    const { store, a } = await two();
    await store.addTool(a.id, "ta", "A tool", "");
    await store.saveReport(a.id, report("r1"), "ta");
    await store.saveReport(a.id, report("r1"));
    expect((await store.report(a.id, "r1"))?.toolId).toBe("ta");
  });

  it("removing a tool keeps its reports, deleting the account removes the tools", async () => {
    const { store, a, b } = await two();
    await store.addTool(a.id, "ta", "A tool", "");
    await store.addTool(b.id, "tb", "B tool", "");
    await store.saveReport(a.id, report("r1"), "ta");
    expect(await store.removeTool(a.id, "ta")).toBe(true);
    expect(await store.removeTool(a.id, "ta")).toBe(false);
    expect(await store.tools(a.id)).toEqual([]);
    expect((await store.report(a.id, "r1"))?.toolId).toBeNull();
    expect(await store.tools(b.id)).toHaveLength(1);
    await store.deleteCustomer(b.id);
    expect(await store.tools(b.id)).toEqual([]);
  });

  it("finds a tool by its name whatever the case, within one account", async () => {
    const { store, a, b } = await two();
    await store.addTool(a.id, "ta", "Screener", "");
    await store.addTool(b.id, "tb", "Screener", "");
    expect((await store.toolNamed(a.id, " screener "))?.id).toBe("ta");
    expect((await store.toolNamed(b.id, "SCREENER"))?.id).toBe("tb");
    expect(await store.toolNamed(a.id, "Other")).toBeUndefined();
  });
});
