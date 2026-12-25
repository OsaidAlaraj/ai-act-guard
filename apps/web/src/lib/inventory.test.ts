import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { VERDICT_ORDER, VERDICT_WORD } from "../components/keel/verdict";
import {
  groupTools,
  MAX_NAME,
  MAX_SOURCE,
  prefillOf,
  problemText,
  stateWord,
  summarise,
  toolInputFrom,
  type ReportRow,
  type ToolRow,
} from "./inventory";

const tool = (id: string, name = `Tool ${id}`): ToolRow => ({ id, name, source: "" });
const report = (
  id: string,
  toolId: string | null,
  counts: [number, number, number],
  day = 1,
): ReportRow => ({
  id,
  toolId,
  tool: "x",
  company: "Northstar",
  createdAt: new Date(Date.UTC(2026, 11, day)),
  applies: counts[0],
  cannotTell: counts[1],
  doesNotApply: counts[2],
});

describe("groupTools", () => {
  it("groups the checks of one tool, newest first, and the latest gives the status", () => {
    const { entries } = groupTools(
      [tool("a")],
      [
        report("old", "a", [0, 0, 40], 1),
        report("new", "a", [2, 1, 39], 5),
        report("mid", "a", [0, 3, 39], 3),
      ],
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]!.history.map((r) => r.id)).toEqual(["new", "mid", "old"]);
    expect(entries[0]!.latest?.id).toBe("new");
    expect(entries[0]!.state).toBe("applies");
    expect(entries[0]!.needsAction).toBe(true);
  });

  it("gives each status from the latest check only", () => {
    const state = (c: [number, number, number]) =>
      groupTools([tool("a")], [report("r", "a", c)]).entries[0]!.state;
    expect(state([1, 5, 9])).toBe("applies");
    expect(state([0, 2, 9])).toBe("cannot-tell");
    expect(state([0, 0, 9])).toBe("does-not-apply");
    expect(state([0, 0, 0])).toBe("not-checked");
    // An older check that applied does not count once a newer one says otherwise.
    const later = groupTools(
      [tool("a")],
      [report("old", "a", [4, 0, 5], 1), report("new", "a", [0, 0, 9], 2)],
    ).entries[0]!;
    expect(later.state).toBe("does-not-apply");
    expect(later.needsAction).toBe(false);
  });

  it("lists a tool with no check as not checked, and keeps reports without a known tool apart", () => {
    const { entries, loose } = groupTools(
      [tool("a"), tool("b")],
      [
        report("r1", "a", [1, 0, 0]),
        report("r2", null, [1, 0, 0]),
        report("r3", "gone", [1, 0, 0]),
      ],
    );
    expect(entries.find((e) => e.tool.id === "b")).toMatchObject({
      state: "not-checked",
      latest: undefined,
      needsAction: false,
      history: [],
    });
    expect(loose.map((r) => r.id).sort()).toEqual(["r2", "r3"]);
  });

  it("orders what needs action first, then by name", () => {
    const { entries } = groupTools(
      [tool("a", "Zed"), tool("b", "Alpha"), tool("c", "Mid"), tool("d", "Beta"), tool("e", "Aaa")],
      [
        report("1", "a", [1, 0, 0]),
        report("2", "b", [0, 0, 9]),
        report("3", "c", [0, 1, 0]),
        report("4", "d", [0, 0, 9]),
      ],
    );
    expect(entries.map((e) => e.tool.name)).toEqual(["Zed", "Mid", "Alpha", "Beta", "Aaa"]);
  });
});

describe("summarise", () => {
  it("counts every verdict the engine has, plus not checked, and they add up", () => {
    const { entries } = groupTools(
      [tool("a"), tool("b"), tool("c"), tool("d"), tool("e")],
      [
        report("1", "a", [1, 0, 0]),
        report("2", "b", [2, 0, 0]),
        report("3", "c", [0, 1, 0]),
        report("4", "d", [0, 0, 5]),
      ],
    );
    const summary = summarise(entries);
    expect(summary.tools).toBe(5);
    expect(summary.needAction).toBe(2);
    expect(summary.byState).toEqual({
      applies: 2,
      "cannot-tell": 1,
      "does-not-apply": 1,
      "not-checked": 1,
    });
    // The keys come from the engine's verdict list, so a renamed verdict cannot be forgotten.
    expect(Object.keys(summary.byState).sort()).toEqual([...VERDICT_ORDER, "not-checked"].sort());
    expect(Object.values(summary.byState).reduce((a, b) => a + b, 0)).toBe(summary.tools);
  });

  it("is all zero for no tools", () => {
    const summary = summarise([]);
    expect(summary.tools).toBe(0);
    expect(Object.values(summary.byState).every((n) => n === 0)).toBe(true);
  });
});

describe("words", () => {
  it("uses the product's verdict words, and none that are banned", () => {
    for (const v of VERDICT_ORDER) expect(stateWord(v)).toBe(VERDICT_WORD[v]);
    expect(stateWord("not-checked")).toBe("Not checked yet");
    const text = [...VERDICT_ORDER.map(stateWord), stateWord("not-checked")].join(" ");
    expect(findBannedWording(text)).toEqual([]);
  });
});

describe("toolInputFrom", () => {
  const ok = (v: unknown) => toolInputFrom(v);
  it("takes a name and a link or a description, trimmed", () => {
    expect(ok({ name: "  Screener ", source: " https://example.test/a " })).toEqual({
      ok: true,
      value: { name: "Screener", source: "https://example.test/a", kind: "link" },
    });
    expect(ok({ name: "Screener", source: "Ranks job applicants" })).toEqual({
      ok: true,
      value: { name: "Screener", source: "Ranks job applicants", kind: "description" },
    });
    expect(ok({ name: "Screener" })).toEqual({
      ok: true,
      value: { name: "Screener", source: "", kind: "none" },
    });
  });

  it("refuses a missing or too long name, and takes exactly the longest allowed", () => {
    expect(ok({ name: "" })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "   " })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: 5 })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "a".repeat(MAX_NAME + 1) })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "a".repeat(MAX_NAME) }).ok).toBe(true);
  });

  it("limits the link or description", () => {
    expect(ok({ name: "a", source: "x".repeat(MAX_SOURCE + 1) })).toEqual({
      ok: false,
      problem: "source",
    });
    expect(ok({ name: "a", source: "x".repeat(MAX_SOURCE) }).ok).toBe(true);
    expect(ok({ name: "a", source: 4 })).toEqual({ ok: false, problem: "source" });
  });

  it("allows only http and https links", () => {
    for (const bad of [
      "javascript:alert(1)",
      "data:text/html,<b>x</b>",
      "ftp://example.test/a",
      "file:///etc/passwd",
      "HTTP:/broken",
      "https://",
      "http://exa mple.test",
      "http://[unclosed",
    ]) {
      expect(ok({ name: "a", source: bad })).toEqual({ ok: false, problem: "source" });
    }
    for (const good of ["http://example.test", "HTTPS://Example.test/x?y=1"]) {
      expect(ok({ name: "a", source: good })).toMatchObject({ ok: true, value: { kind: "link" } });
    }
    // A sentence with a colon is a description, not a scheme.
    expect(ok({ name: "a", source: "Note: it ranks CVs" })).toMatchObject({
      ok: true,
      value: { kind: "description" },
    });
  });

  it("refuses NUL and control characters anywhere, but keeps a new line in a description", () => {
    expect(ok({ name: "a\u0000b" })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "a", source: "x\u0000" })).toEqual({ ok: false, problem: "source" });
    expect(ok({ name: "a\u001b[31m" })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "a\nb" })).toEqual({ ok: false, problem: "name" });
    expect(ok({ name: "a", source: "line one\nline two" }).ok).toBe(true);
    expect(ok({ name: "a", source: "tab\tx\u007f" })).toEqual({ ok: false, problem: "source" });
  });

  it("refuses anything that is not an object", () => {
    for (const v of [null, undefined, "x", 3, [], [{ name: "a" }]]) {
      expect(ok(v)).toEqual({ ok: false, problem: "bad" });
    }
  });
});

describe("prefillOf", () => {
  it("puts a link in the link field and words in the description field, never both", () => {
    expect(
      prefillOf({ id: "a", name: "Screener", source: "https://example.test/x" }, "Northstar"),
    ).toEqual({
      tool: "Screener",
      company: "Northstar",
      link: "https://example.test/x",
      description: "",
    });
    expect(prefillOf({ id: "a", name: "Screener", source: "Ranks CVs" })).toEqual({
      tool: "Screener",
      company: "",
      link: "",
      description: "Ranks CVs",
    });
    // Stored text that is no longer an allowed address is not passed on as one.
    expect(prefillOf({ id: "a", name: "S", source: "javascript:alert(1)" })).toMatchObject({
      link: "",
      description: "",
    });
    expect(prefillOf({ id: "a", name: "S", source: "" })).toMatchObject({
      link: "",
      description: "",
    });
  });
});

describe("problemText", () => {
  it("says each refusal in words, with the real limits, and none of the banned words", () => {
    const all = ["name", "source", "full", "bad", undefined].map(problemText);
    expect(new Set(all).size).toBe(4); // "bad" and no reason share one sentence
    expect(problemText("name")).toContain(String(MAX_NAME));
    expect(problemText("source")).toContain(String(MAX_SOURCE));
    expect(findBannedWording(all.join(" "))).toEqual([]);
  });
});

describe("details that were left unchecked", () => {
  it("lists reports in no tool newest first", () => {
    const { loose } = groupTools(
      [],
      [report("old", null, [1, 0, 0], 1), report("new", null, [1, 0, 0], 9)],
    );
    expect(loose.map((r) => r.id)).toEqual(["new", "old"]);
  });

  it("says a full list and an unknown refusal in their own words", () => {
    expect(problemText("full")).toBe("Your list is full. Remove a tool before adding another.");
    expect(problemText("bad")).toBe("We could not do that. Try again in a moment.");
    expect(problemText("name")).not.toBe(problemText("source"));
  });
});
