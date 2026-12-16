import { describe, expect, it } from "vitest";
import { byDay, csvCell, filterLog, LOG_COLUMNS, toCsv, type LogRow } from "./log-data";

const NOW = new Date("2026-12-15T12:00:00Z");
const row = (over: Partial<LogRow>): LogRow => ({
  id: "a",
  createdAt: NOW,
  lastSeenAt: NOW,
  seen: 1,
  company: "Northstar",
  tool: "Screener",
  link: "",
  role: "deployer",
  level: "automatic",
  highStakes: false,
  applies: 1,
  cannotTell: 2,
  doesNotApply: 3,
  reasons: [],
  input: "{}",
  ...over,
});

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
    expect(csvCell("plain")).toBe("plain");
  });

  it("defuses a cell that a spreadsheet would run as a formula", () => {
    for (const bad of ["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"]) {
      expect(csvCell(bad).replace(/^"/, "")).toMatch(/^'/);
    }
  });
});

describe("toCsv", () => {
  it("has a header per column and one line per row, without the stored answers", () => {
    const csv = toCsv([row({ company: "=cmd" }), row({ id: "b", reasons: ["x", "y"] })]);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(LOG_COLUMNS.map((c) => c.header).join(","));
    expect(csv).toContain("'=cmd");
    expect(csv).toContain("x; y");
    expect(csv).not.toContain("{}");
  });
});

describe("filterLog", () => {
  const rows = [
    row({ id: "new" }),
    row({
      id: "old",
      createdAt: new Date("2026-11-01T00:00:00Z"),
      level: "lawyer",
      role: "provider",
    }),
  ];
  it("keeps what matches the period, review level and role", () => {
    const ids = (f: Parameters<typeof filterLog>[1]) => filterLog(rows, f, NOW).map((r) => r.id);
    expect(ids({})).toEqual(["new", "old"]);
    expect(ids({ period: "7d" })).toEqual(["new"]);
    expect(ids({ period: "today" })).toEqual(["new"]);
    expect(ids({ level: "lawyer" })).toEqual(["old"]);
    expect(ids({ level: "expert" })).toEqual(["old"]);
    expect(ids({ role: "provider" })).toEqual(["old"]);
    expect(ids({ period: "7d", role: "provider" })).toEqual([]);
  });
});

describe("byDay", () => {
  it("counts the last days, newest first, including days with none", () => {
    const days = byDay(
      [row({}), row({}), row({ createdAt: new Date("2026-12-13T09:00:00Z") })],
      3,
      NOW,
    );
    expect(days).toEqual([
      { day: "2026-12-15", count: 2 },
      { day: "2026-12-14", count: 0 },
      { day: "2026-12-13", count: 1 },
    ]);
  });
});
