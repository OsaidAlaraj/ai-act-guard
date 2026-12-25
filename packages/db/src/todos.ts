// The to-do tracker of a saved report: owner, due date, status and note per to-do.
import { and, eq } from "drizzle-orm";
import { isDefaultTodo, type TodoStatus, type TodoValues } from "@aag/engine";
import type { Db } from "./cases";
import * as schema from "./schema";

const { reportTodos, savedReports } = schema;

export interface StoredTodo extends TodoValues {
  readonly key: string;
  readonly updatedAt: Date;
}

export function todoStore(db: Db) {
  /** True when this customer holds this saved report: nothing else may be read or written. */
  const holds = async (customerId: string, reportId: string) => {
    const [row] = await db
      .select({ id: savedReports.id })
      .from(savedReports)
      .where(and(eq(savedReports.customerId, customerId), eq(savedReports.id, reportId)));
    return row !== undefined;
  };
  return {
    /** The touched to-dos of one of this customer's reports; none for a report they do not hold. */
    async forReport(customerId: string, reportId: string): Promise<StoredTodo[]> {
      const rows = await db
        .select()
        .from(reportTodos)
        .where(and(eq(reportTodos.customerId, customerId), eq(reportTodos.reportId, reportId)));
      return rows.map((r) => ({
        key: r.todoKey,
        owner: r.owner,
        due: r.due,
        status: r.status as TodoStatus,
        note: r.note,
        updatedAt: r.updatedAt,
      }));
    },
    /**
     * Records the to-do; back to untouched removes its row. False when the customer does not hold
     * the report.
     */
    async save(
      customerId: string,
      reportId: string,
      key: string,
      values: TodoValues,
      now = new Date(),
    ): Promise<boolean> {
      if (!(await holds(customerId, reportId))) return false;
      if (isDefaultTodo(values)) {
        await db
          .delete(reportTodos)
          .where(
            and(
              eq(reportTodos.customerId, customerId),
              eq(reportTodos.reportId, reportId),
              eq(reportTodos.todoKey, key),
            ),
          );
        return true;
      }
      const set = { ...values, updatedAt: now };
      await db
        .insert(reportTodos)
        .values({ customerId, reportId, todoKey: key, ...set })
        .onConflictDoUpdate({
          target: [reportTodos.customerId, reportTodos.reportId, reportTodos.todoKey],
          set,
        });
      return true;
    },
  };
}
