// The to-do list of a saved report, with the key each to-do is tracked under. The list is the
// report's own (the same steps its "To do" tab and PDF show); nothing here names a to-do by hand.
import { todoKeys } from "@aag/engine";
import { tasksOf, type Task } from "../components/report/model";
import { restore, view } from "../lib/flow";

export interface KeyedTask extends Task {
  readonly key: string;
}

/** The steps of this saved report, each with its key; none when the saved flow has no result. */
export function keyedTasks(saved: string): KeyedTask[] {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return [];
  const tasks = tasksOf(flow, current.result);
  const keys = todoKeys(tasks.map((t) => t.title));
  return tasks.map((task, i) => ({ ...task, key: keys[i]! }));
}

/** Today as a "YYYY-MM-DD" day in UTC, the day the tracker counts lateness from. */
export const today = (now: Date = new Date()): string => now.toISOString().slice(0, 10);
