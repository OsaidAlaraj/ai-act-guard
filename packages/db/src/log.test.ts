import { describe, expect, it } from "vitest";
import { logStore, MAX_LOG, type NewAssessment } from "./log";
import { openLocalDb } from "./local";

const entry = (id: string, level = "automatic"): NewAssessment => ({
  id,
  company: "Northstar",
  tool: "Screener",
  link: "",
  role: "deployer",
  level,
  highStakes: false,
  applies: 3,
  cannotTell: 1,
  doesNotApply: 20,
  reasons: [],
  input: "{}",
});

describe("logStore", () => {
  it("keeps one row per assessment, counts repeats, and lists the newest first", async () => {
    const log = logStore(await openLocalDb());
    expect(await log.record(entry("a"))).toBe(true);
    expect(await log.record(entry("b", "lawyer"))).toBe(true);
    expect(await log.record(entry("a"))).toBe(true);
    const rows = await log.list();
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.id === "a")).toMatchObject({ seen: 2 });
    expect(rows.find((r) => r.id === "b")).toMatchObject({ seen: 1, level: "lawyer" });
    expect((await log.get("b"))?.company).toBe("Northstar");
    expect(await log.get("missing")).toBeUndefined();
  });

  it("refuses new rows past the ceiling but still counts one it holds", async () => {
    const log = logStore(await openLocalDb());
    for (let i = 0; i < MAX_LOG; i += 1) expect(await log.record(entry(`r${i}`))).toBe(true);
    expect(await log.record(entry("one-too-many"))).toBe(false);
    expect(await log.record(entry("r0"))).toBe(true);
    expect((await log.get("r0"))?.seen).toBe(2);
  }, 60_000);
});
