import { describe, expect, it } from "vitest";
import { caseStore, MAX_CASES, type NewCase } from "./cases";
import { openLocalDb } from "./local";

const entry = (id: string, level = "compliance-expert"): NewCase => ({
  id,
  company: "Northstar",
  tool: "Screener",
  level,
  role: "deployer",
  reasons: ["Unclear answers"],
  highStakes: false,
  input: "{}",
});

describe("caseStore", () => {
  it("stores a case once, lists lawyer cases first, and keeps the expert's answers", async () => {
    const store = caseStore(await openLocalDb());
    await store.save(entry("a"));
    await store.save(entry("a"));
    await store.save(entry("b", "lawyer"));
    expect((await store.list()).map((c) => c.id)).toEqual(["b", "a"]);

    await store.answer("a", "role", "Deployer", "expert@example.test");
    await store.answer("a", "role", "Provider", "other@example.test");
    expect(await store.answers("a")).toMatchObject([
      { part: "role", answer: "Provider", author: "other@example.test" },
    ]);
    await store.answer("a", "role", "", "other@example.test");
    expect(await store.answers("a")).toEqual([]);

    await store.describe("a", "A screening tool.");
    expect((await store.get("a"))?.description).toBe("A screening tool.");
  });

  it("refuses new cases past the ceiling but still accepts one it holds", async () => {
    const store = caseStore(await openLocalDb());
    for (let i = 0; i < MAX_CASES; i += 1) expect(await store.save(entry(`c${i}`))).toBe(true);
    expect(await store.save(entry("one-too-many"))).toBe(false);
    expect(await store.save(entry("c0"))).toBe(true);
  }, 60_000);
});
