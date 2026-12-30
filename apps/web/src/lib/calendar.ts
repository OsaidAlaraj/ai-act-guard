// The report's dates as a calendar file (RFC 5545), made in the browser from the report's own
// "Your deadlines" section, so it cannot hold a date the report does not show.
import { PRODUCT_NAME } from "./brand";
import { exportName } from "./file-name";
import type { ReportSection } from "@aag/engine";

const NOTICE = "Indicative assessment, not legal advice. AI-generated.";

/** RFC 5545 §3.3.11: what TEXT may not carry as it is. Other control characters are dropped. */
const escapeText = (value: string): string =>
  value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\P{Cc}\n\t]/gu, "")
    .replace(/[\\;,]/g, "\\$&")
    .replace(/\n/g, "\\n");

/** §3.1: a line holds 75 octets at most; the rest follows on lines that start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const next = encoder.encode(char).length;
    if (size + next > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += next;
  }
  return out;
}

const compact = (date: Date): string => date.toISOString().slice(0, 10).replaceAll("-", "");

/** The line in the diary: what changes that day, cut short, and for which tool. */
function title(line: string, tool: string): string {
  const what = line.length > 80 ? `${line.slice(0, line.lastIndexOf(" ", 80))}…` : line;
  return `${what || "EU AI Act date"} (${tool})`;
}

/** Keeps a tool's events apart from another tool's, and the same on a second download. */
function mark(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

/** One all-day event per date in the timeline; nothing when the report shows no date. */
export function calendarFile(
  sections: readonly ReportSection[],
  tool: string,
  now: Date,
): string | undefined {
  const byDate = new Map<string, string[]>();
  for (const block of sections.find((s) => s.id === "timeline")?.blocks ?? []) {
    if (block.type !== "item") continue;
    byDate.set(block.heading, [...(byDate.get(block.heading) ?? []), ...block.lines]);
  }
  // A date already passed is not something to put in a diary.
  const today = now.toISOString().slice(0, 10);
  for (const date of [...byDate.keys()]) if (date < today) byDate.delete(date);
  if (byDate.size === 0) return undefined;
  const version = sections
    .find((s) => s.id === "smallprint")
    ?.blocks.flatMap((b) => (b.type === "text" ? [b.text] : []))
    .find((t) => t.startsWith("Legal content version"));
  const caveat = ["Dates can change; check your report again.", ...(version ? [version] : [])];
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  const events = [...byDate].flatMap(([date, lines]) => {
    const start = new Date(`${date}T00:00:00Z`);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 1);
    return [
      "BEGIN:VEVENT",
      `UID:${compact(start)}-${mark(tool)}@keel`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`,
      `DTEND;VALUE=DATE:${compact(end)}`,
      `SUMMARY:${escapeText(title(lines[0] ?? "", tool))}`,
      `DESCRIPTION:${escapeText([NOTICE, ...lines, ...caveat].join("\n"))}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    ];
  });
  const calendar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${PRODUCT_NAME}//Report dates//EN`,
    ...events,
    "END:VCALENDAR",
  ];
  return calendar.map((line) => `${fold(line)}\r\n`).join("");
}

/** Hands the file to the browser. */
export function saveCalendar(file: string, tool: string) {
  const url = URL.createObjectURL(new Blob([file], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = exportName(tool, "dates", "ics");
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
