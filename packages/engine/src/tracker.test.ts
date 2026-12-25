import { describe, expect, it } from "vitest";
import {
  DUE_MAX,
  DUE_MIN,
  NOTE_MAX,
  OWNER_MAX,
  TODO_STATUSES,
  isDefaultTodo,
  isOverdue,
  parseTodoValues,
  summarizeTodos,
  todoKeys,
  type TodoValues,
} from "./tracker";
import { findBannedWording } from "./legal-test";

const base = { owner: "Ada", due: "2026-03-01", status: "open", note: "Ask the vendor" };
const ok = (input: unknown) => {
  const r = parseTodoValues(input);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const bad = (input: unknown) => {
  const r = parseTodoValues(input);
  return r.ok ? undefined : r.error;
};

describe("todoKeys", () => {
  it("derives one stable key per to-do from the titles it is given", () => {
    const titles = ["Write a policy.", "Check the vendor's notice.", "Train staff"];
    const keys = todoKeys(titles);
    expect(keys).toHaveLength(titles.length);
    expect(new Set(keys).size).toBe(titles.length);
    // The same list in another order gives each title the same key.
    const swapped = todoKeys([...titles].reverse());
    expect(swapped).toEqual([...keys].reverse());
  });

  it("tells two to-dos with the same title apart, in order", () => {
    const [a, b, c] = todoKeys(["Same", "Same", "Same"]);
    expect(a).not.toMatch(/-2$/);
    expect(new Set([a, b, c]).size).toBe(3);
    expect(todoKeys(["Same", "Other", "Same"])[2]).toBe(b);
  });

  it("gives long titles that differ late different keys, and keeps keys short and plain", () => {
    const long = "x".repeat(200);
    const [a, b] = todoKeys([`${long}a`, `${long}b`]);
    expect(a).not.toBe(b);
    for (const key of [a, b, ...todoKeys(["Ünïcode — title?!"])]) {
      expect(key).toMatch(/^[a-z0-9-]{1,80}$/);
    }
  });

  it("keeps today's key format, because keys are stored with customers' notes", () => {
    expect(
      todoKeys([
        "Write a policy.",
        "  --Ünïcode — title?!--",
        "???",
        "x".repeat(60),
        "Same",
        "Same",
        "Same",
      ]),
    ).toEqual([
      "write-a-policy-d9dffb3b",
      "unicode-title-70b14c5b",
      "todo-7bcac794",
      `${"x".repeat(48)}-37d12e35`,
      "same-4d38965b",
      "same-4d38965b-2",
      "same-4d38965b-3",
    ]);
    // A cut that would end on a dash drops the dash.
    const [cut] = todoKeys([`${"a".repeat(47)} b`]);
    expect(cut).toMatch(/^a{47}-[0-9a-f]{8}$/);
  });

  it("gives no keys for no to-dos", () => {
    expect(todoKeys([])).toEqual([]);
  });
});

describe("parseTodoValues", () => {
  it("accepts a full to-do and trims the text", () => {
    expect(ok({ ...base, owner: "  Ada Lovelace ", note: " call them \n" })).toEqual({
      owner: "Ada Lovelace",
      due: "2026-03-01",
      status: "open",
      note: "call them",
    });
  });

  it("turns empty or missing owner, due and note into null", () => {
    expect(ok({ status: "done" })).toEqual({ owner: null, due: null, status: "done", note: null });
    expect(ok({ status: "open", owner: "  ", due: "", note: "" })).toEqual({
      owner: null,
      due: null,
      status: "open",
      note: null,
    });
  });

  it("knows exactly the three statuses", () => {
    expect(TODO_STATUSES).toEqual(["open", "in-progress", "done"]);
    for (const status of TODO_STATUSES) expect(ok({ status }).status).toBe(status);
    for (const status of ["Open", "closed", "", undefined, null, 1, "in progress"]) {
      expect(bad({ status })).toMatch(/status/i);
    }
  });

  it("accepts only real calendar dates inside the range", () => {
    expect(ok({ status: "open", due: DUE_MIN }).due).toBe(DUE_MIN);
    expect(ok({ status: "open", due: DUE_MAX }).due).toBe(DUE_MAX);
    expect(ok({ status: "open", due: "2028-02-29" }).due).toBe("2028-02-29");
    for (const due of [
      "2026-02-30",
      "2027-02-29",
      "2026-13-01",
      "2026-00-10",
      "2026-1-5",
      "01/02/2026",
      "2026-03-01T10:00:00Z",
      "1999-12-31",
      "2101-01-01",
      " 2026-03-01",
      20260301,
      {},
    ]) {
      expect(bad({ status: "open", due }), String(due)).toMatch(/date/i);
    }
  });

  it("limits owner and note, to the character", () => {
    expect(ok({ status: "open", owner: "o".repeat(OWNER_MAX) }).owner).toHaveLength(OWNER_MAX);
    expect(bad({ status: "open", owner: "o".repeat(OWNER_MAX + 1) })).toMatch(/owner/i);
    expect(ok({ status: "open", note: "n".repeat(NOTE_MAX) }).note).toHaveLength(NOTE_MAX);
    expect(bad({ status: "open", note: "n".repeat(NOTE_MAX + 1) })).toMatch(/note/i);
  });

  it("rejects NUL and other control characters, but lets a note have new lines and tabs", () => {
    for (const text of ["a\u0000b", "a\u0007b", "a\u001bb", "a\u007fb"]) {
      expect(bad({ status: "open", owner: text })).toMatch(/owner/i);
      expect(bad({ status: "open", note: text })).toMatch(/note/i);
    }
    expect(bad({ status: "open", owner: "two\nlines" })).toMatch(/owner/i);
    expect(ok({ status: "open", note: "line one\n\tline two" }).note).toBe("line one\n\tline two");
  });

  it("rejects anything that is not an object, and text fields that are not text", () => {
    for (const input of [null, undefined, [], "x", 5, true]) expect(bad(input)).toMatch(/object/);
    expect(ok({ status: "open", due: null }).due).toBeNull();
    expect(bad({ status: "open", owner: 5 })).toMatch(/owner/i);
    expect(bad({ status: "open", note: { a: 1 } })).toMatch(/note/i);
  });

  it("never uses banned wording in its messages", () => {
    const messages = [bad(null), bad({ status: "x" }), bad({ status: "open", due: "x" })].join(" ");
    expect(findBannedWording(messages)).toEqual([]);
  });
});

describe("isOverdue", () => {
  const today = "2026-06-15";
  it("is overdue only when a not-done to-do is due before today", () => {
    expect(isOverdue({ status: "open", due: "2026-06-14" }, today)).toBe(true);
    expect(isOverdue({ status: "in-progress", due: "2026-06-14" }, today)).toBe(true);
    // Due today is not yet late; due later is not late.
    expect(isOverdue({ status: "open", due: "2026-06-15" }, today)).toBe(false);
    expect(isOverdue({ status: "open", due: "2026-06-16" }, today)).toBe(false);
  });
  it("is never overdue when done or without a date", () => {
    expect(isOverdue({ status: "done", due: "2020-01-01" }, today)).toBe(false);
    expect(isOverdue({ status: "open", due: null }, today)).toBe(false);
  });
  it("compares across months and years as dates, not as numbers", () => {
    expect(isOverdue({ status: "open", due: "2025-12-31" }, "2026-01-01")).toBe(true);
    expect(isOverdue({ status: "open", due: "2026-09-01" }, "2026-10-01")).toBe(true);
    expect(isOverdue({ status: "open", due: "2026-10-01" }, "2026-09-30")).toBe(false);
  });
});

describe("isDefaultTodo and summarizeTodos", () => {
  const blank: TodoValues = { owner: null, due: null, status: "open", note: null };
  it("sees an untouched to-do as the default, and any change as not", () => {
    expect(isDefaultTodo(blank)).toBe(true);
    expect(isDefaultTodo({ ...blank, owner: "A" })).toBe(false);
    expect(isDefaultTodo({ ...blank, due: "2026-01-01" })).toBe(false);
    expect(isDefaultTodo({ ...blank, status: "in-progress" })).toBe(false);
    expect(isDefaultTodo({ ...blank, note: "n" })).toBe(false);
  });

  it("counts every to-do once: the ones nobody touched are open", () => {
    const touched: TodoValues[] = [
      { ...blank, status: "done", due: "2020-01-01" },
      { ...blank, status: "in-progress", due: "2020-01-01" },
      { ...blank, due: "2030-01-01" },
    ];
    expect(summarizeTodos(5, touched, "2026-06-15")).toEqual({
      total: 5,
      open: 3,
      inProgress: 1,
      done: 1,
      overdue: 1,
    });
  });
});
