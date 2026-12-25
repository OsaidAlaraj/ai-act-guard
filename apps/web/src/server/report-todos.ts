// The to-do list of a saved report, with the key each to-do is tracked under. The list is the
// report's own (the same steps its "To do" tab and PDF show); nothing here names a to-do by hand.
import { todoKeys } from "@aag/engine";
import { tasksOf, type Task } from "../components/report/model";
import { restore, view } from "../lib/flow";

export interface KeyedTask extends Task {
  readonly key: string;
}

const kept = new Map<string, KeyedTask[]>();
const KEPT_MAX = 100;

/** A report id that is safe to look up: some text, not too long, no NUL or other control characters. */
export const plainId = (id: string, max: number): boolean =>
  id !== "" && id.length <= max && !/[\u0000-\u001f\u007f]/.test(id);

/**
 * The steps of this saved report, each with its key; none when the saved flow has no result.
 * Working them out takes about a second, so the last few are kept: the same answers give the same steps.
 */
export function keyedTasks(saved: string): KeyedTask[] {
  const held = kept.get(saved);
  if (held) return held;
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return [];
  const tasks = tasksOf(flow, current.result);
  const keys = todoKeys(tasks.map((t) => t.title));
  const keyed = tasks.map((task, i) => ({ ...task, key: keys[i]! }));
  if (kept.size >= KEPT_MAX) kept.delete(kept.keys().next().value!);
  kept.set(saved, keyed);
  return keyed;
}

/** Today as a "YYYY-MM-DD" day in UTC, the day the tracker counts lateness from. */
export const today = (now: Date = new Date()): string => now.toISOString().slice(0, 10);
