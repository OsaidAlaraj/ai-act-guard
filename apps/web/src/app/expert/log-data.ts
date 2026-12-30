// The assessment log as the console and the download see it: filters, day counts, CSV.
import type { logStore } from "@aag/db";

export type LogRow = Awaited<ReturnType<ReturnType<typeof logStore>["list"]>>[number];

export const PERIODS = { all: "All time", "7d": "Last 7 days", today: "Today" } as const;
export const LEVEL_FILTERS = {
  all: "Any result",
  expert: "Expert check recommended",
  automatic: "No expert needed",
} as const;

export interface LogFilter {
  readonly period?: string | undefined;
  /** "expert" is any level above automatic; otherwise a review level as stored. */
  readonly level?: string | undefined;
  readonly role?: string | undefined;
}

const DAY = 86_400_000;
const dayKey = (date: Date) => date.toISOString().slice(0, 10);

export function filterLog(rows: readonly LogRow[], filter: LogFilter, now = new Date()): LogRow[] {
  const since =
    filter.period === "today"
      ? new Date(`${dayKey(now)}T00:00:00Z`).getTime()
      : filter.period === "7d"
        ? new Date(`${dayKey(new Date(now.getTime() - 6 * DAY))}T00:00:00Z`).getTime()
        : 0;
  return rows.filter(
    (r) =>
      r.createdAt.getTime() >= since &&
      (!filter.level ||
        filter.level === "all" ||
        (filter.level === "expert" ? r.level !== "automatic" : r.level === filter.level)) &&
      (!filter.role || filter.role === "all" || r.role === filter.role),
  );
}

/** The last `days` days, newest first, with a zero for a day nothing was finished. */
export function byDay(rows: readonly LogRow[], days: number, now = new Date()) {
  return Array.from({ length: days }, (_, i) => {
    const day = dayKey(new Date(now.getTime() - i * DAY));
    return { day, count: rows.filter((r) => dayKey(r.createdAt) === day).length };
  });
}

/** One cell, quoted when needed; a leading =, +, - or @ is defused so a spreadsheet shows text. */
export function csvCell(value: string | number | boolean | Date): string {
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const LOG_COLUMNS: readonly {
  readonly header: string;
  readonly value: (row: LogRow) => string | number | boolean | Date;
}[] = [
  { header: "id", value: (r) => r.id },
  { header: "first_seen", value: (r) => r.createdAt },
  { header: "last_seen", value: (r) => r.lastSeenAt },
  { header: "times_seen", value: (r) => r.seen },
  { header: "company", value: (r) => r.company },
  { header: "tool", value: (r) => r.tool },
  { header: "page_address", value: (r) => r.link },
  { header: "role", value: (r) => r.role },
  { header: "review_level", value: (r) => r.level },
  { header: "high_stakes", value: (r) => r.highStakes },
  { header: "applies", value: (r) => r.applies },
  { header: "cannot_tell_yet", value: (r) => r.cannotTell },
  { header: "does_not_apply", value: (r) => r.doesNotApply },
  { header: "review_reasons", value: (r) => r.reasons.join("; ") },
];

/** The table as CSV: a line per assessment. The stored answers are only in the JSON download. */
export function toCsv(rows: readonly LogRow[]): string {
  const lines = [
    LOG_COLUMNS.map((c) => c.header).join(","),
    ...rows.map((r) => LOG_COLUMNS.map((c) => csvCell(c.value(r))).join(",")),
  ];
  return `${lines.join("\r\n")}\r\n`;
}
