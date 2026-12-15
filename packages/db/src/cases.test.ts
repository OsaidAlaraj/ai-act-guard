import { describe, expect, it } from "vitest";
import {
  caseStore,
  expertStore,
  testCaseStore,
  MAX_CASES,
  MAX_TEST_CASES,
  type NewCase,
} from "./cases";
import { openLocalDb } from "./local";
import * as schema from "./schema";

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

describe("testCaseStore", () => {
  const data = (id: string, title = "Chatbot") => ({
    id,
    title,
    description: "An invented chatbot.",
    facts: { usesAi: "yes" },
  });

  it("migrates the test_cases table with these columns", async () => {
    const db = await openLocalDb();
    const found = await db.execute(
      "select column_name from information_schema.columns where table_name = 'test_cases'",
    );
    const names = (found.rows as { column_name: string }[]).map((r) => r.column_name).sort();
    expect(names).toEqual(["author", "created_at", "data", "id", "updated_at"]);
  });

  it("stores a case, replaces it on a second save, and stops at the ceiling", async () => {
    const store = testCaseStore(await openLocalDb());
    await store.save(data("a"), "first@example.test");
    await store.save(data("a", "Changed"), "second@example.test");
    expect(await store.list()).toMatchObject([
      { id: "a", author: "second@example.test", data: { title: "Changed" } },
    ]);
    for (let i = 1; i < MAX_TEST_CASES; i += 1)
      expect(await store.save(data(`c${i}`), "a")).toBe(true);
    expect(await store.save(data("one-too-many"), "a")).toBe(false);
    expect(await store.save(data("a"), "a")).toBe(true);
  }, 60_000);
});

describe("the expert console's views", () => {
  it("says which cases are answered and by whom, newest answers first", async () => {
    const store = caseStore(await openLocalDb());
    await store.save(entry("a", "lawyer"));
    await store.save(entry("b"));
    await store.save(entry("c"));
    await store.answer("b", "role", "Deployer", "one@example.test");
    await store.answer("b", "escalation", "lawyer", "two@example.test");
    await store.answer("c", "role", "Provider", "one@example.test");
    const state = Object.fromEntries((await store.listWithState()).map((c) => [c.id, c]));
    expect(state["a"]).toMatchObject({ answers: 0, lastAnswerBy: null });
    expect(state["b"]).toMatchObject({ answers: 2 });
    expect(state["c"]).toMatchObject({ answers: 1, lastAnswerBy: "one@example.test" });
    const recent = await store.recentAnswers(2);
    expect(recent).toHaveLength(2);
    expect(recent[0]!.updatedAt.getTime()).toBeGreaterThanOrEqual(recent[1]!.updatedAt.getTime());
  });

  it("lists the experts who have signed up, oldest first", async () => {
    const db = await openLocalDb();
    await db.insert(schema.user).values([
      { id: "2", name: "Later", email: "later@example.test", createdAt: new Date("2026-02-01") },
      { id: "1", name: "First", email: "first@example.test", createdAt: new Date("2026-01-01") },
    ]);
    expect((await expertStore(db).list()).map((u) => u.email)).toEqual([
      "first@example.test",
      "later@example.test",
    ]);
  });
});
