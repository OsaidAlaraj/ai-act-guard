// The to-do tracker's rules, pure: what a customer may record against each to-do of a saved
// report. The to-do list itself comes from the report; nothing here lists to-dos by hand.

export const TODO_STATUSES = ["open", "in-progress", "done"] as const;
export type TodoStatus = (typeof TODO_STATUSES)[number];

export const OWNER_MAX = 80;
export const NOTE_MAX = 500;
/** Dates a customer may set: far enough either side to be a typo when outside. */
export const DUE_MIN = "2000-01-01";
export const DUE_MAX = "2100-12-31";

export interface TodoValues {
  readonly owner: string | null;
  /** A calendar day, "YYYY-MM-DD". */
  readonly due: string | null;
  readonly status: TodoStatus;
  readonly note: string | null;
}

export type ParsedTodo =
  | { readonly ok: true; readonly value: TodoValues }
  | { readonly ok: false; readonly error: string };

/** FNV-1a, 32 bits: a short fingerprint so long titles that differ late keep different keys. */
function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/**
 * One stable key per to-do, from the titles of the report's own list. The key follows the title,
 * not the position, so reordering does not move a customer's notes; two to-dos with the same
 * title are told apart by their order among equals.
 */
export function todoKeys(titles: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return titles.map((title) => {
    const slug = title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48)
      .replace(/-+$/g, "");
    const base = `${slug || "todo"}-${fingerprint(title)}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base}-${count}`;
  });
}

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const LINE_BREAK = /[\n\r\t]/;

/** Plain text only: no NUL or control characters; a note may keep new lines and tabs. */
function text(
  value: unknown,
  label: string,
  max: number,
  multiline: boolean,
): { error: string } | { text: string | null } {
  if (value === undefined || value === null) return { text: null };
  if (typeof value !== "string") return { error: `The ${label} must be text.` };
  if (CONTROL.test(value) || (!multiline && LINE_BREAK.test(value))) {
    return { error: `The ${label} has a character that is not allowed.` };
  }
  const trimmed = value.trim();
  if (trimmed.length > max) return { error: `The ${label} is longer than ${max} characters.` };
  return { text: trimmed === "" ? null : trimmed };
}

/** True for a real calendar day written "YYYY-MM-DD" inside the allowed range. */
function isCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < DUE_MIN || value > DUE_MAX) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/** Reads what a customer sent for one to-do; the first thing wrong is named in plain words. */
export function parseTodoValues(input: unknown): ParsedTodo {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Send the to-do as an object." };
  }
  const given = input as Record<string, unknown>;
  const status = TODO_STATUSES.find((s) => s === given.status);
  if (!status) return { ok: false, error: "The status must be open, in-progress or done." };
  const owner = text(given.owner, "owner", OWNER_MAX, false);
  if ("error" in owner) return { ok: false, error: owner.error };
  const note = text(given.note, "note", NOTE_MAX, true);
  if ("error" in note) return { ok: false, error: note.error };
  let due: string | null = null;
  if (given.due !== undefined && given.due !== null && given.due !== "") {
    if (typeof given.due !== "string" || !isCalendarDay(given.due)) {
      return { ok: false, error: `The due date must be a real day from ${DUE_MIN} to ${DUE_MAX}.` };
    }
    due = given.due;
  }
  return { ok: true, value: { owner: owner.text, due, status, note: note.text } };
}

/** Late: a to-do that is not done and was due before `today` (both "YYYY-MM-DD"). */
export function isOverdue(todo: Pick<TodoValues, "status" | "due">, today: string): boolean {
  return todo.status !== "done" && todo.due !== null && todo.due < today;
}

/** A to-do nobody has touched: nothing is stored for it. */
export const isDefaultTodo = (todo: TodoValues): boolean =>
  todo.status === "open" && todo.owner === null && todo.due === null && todo.note === null;

export interface TodoSummary {
  readonly total: number;
  readonly open: number;
  readonly inProgress: number;
  readonly done: number;
  readonly overdue: number;
}

/** Counts across the whole list: `total` to-dos in the report, of which `touched` are stored. */
export function summarizeTodos(
  total: number,
  touched: readonly TodoValues[],
  today: string,
): TodoSummary {
  const inProgress = touched.filter((t) => t.status === "in-progress").length;
  const done = touched.filter((t) => t.status === "done").length;
  return {
    total,
    open: total - inProgress - done,
    inProgress,
    done,
    overdue: touched.filter((t) => isOverdue(t, today)).length,
  };
}
