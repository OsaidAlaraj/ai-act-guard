import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { calendarFile } from "./calendar";
import { restore } from "./flow";
import { reportSections } from "./report-input";

const NOW = new Date("2026-12-26T10:11:12.345Z");
/** Before every date of the timeline, so all of them are written. */
const BEFORE = new Date("2025-01-01T00:00:00.000Z");
const sectionsFor = (id: string, tool = "CV Screener") => {
  const { facts } = FULL_SCENARIOS.find((s) => s.id === id)!;
  const run = runFull(facts);
  const flow = restore(
    JSON.stringify({ started: true, tool, answers: facts, order: run.questionsAsked }),
  );
  return reportSections(flow, run.result, "2026-12-26");
};
const unfold = (ics: string) => ics.replace(/\r\n /g, "");
const dates = (ics: string) =>
  [...unfold(ics).matchAll(/^DTSTART;VALUE=DATE:(\d{8})\r$/gm)].map((m) => m[1]!);
const bytes = (text: string) => new TextEncoder().encode(text).length;

describe("the calendar file", () => {
  it("holds exactly the dates of the report's timeline, one event each, for every scenario", () => {
    for (const { id } of FULL_SCENARIOS) {
      const sections = sectionsFor(id);
      const timeline = sections.find((s) => s.id === "timeline")!.blocks;
      const shown = [
        ...new Set(
          timeline.flatMap((b) => (b.type === "item" ? [b.heading.replaceAll("-", "")] : [])),
        ),
      ].filter((date) => date >= "20261226");
      const ics = calendarFile(sections, "CV Screener", NOW);
      if (!shown.length) {
        expect(ics, id).toBeUndefined();
        continue;
      }
      expect(dates(ics!), id).toEqual(shown);
      const text = unfold(ics!);
      expect(text.match(/^BEGIN:VEVENT\r$/gm), id).toHaveLength(shown.length);
      expect(
        text.match(/^DESCRIPTION:.*Indicative assessment\\, not legal advice\./gm),
        id,
      ).toHaveLength(shown.length);
      expect(findBannedWording(text.replace(/not legal advice/g, "")), id).toEqual([]);
    }
  });

  it("is laid out as RFC 5545 asks: CRLF, required lines, 75 octets at most", () => {
    const ics = calendarFile(sectionsFor("H1"), "Prüfer ".repeat(20), BEFORE)!;
    expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:")).toBe(true);
    expect(ics.endsWith("END:VEVENT\r\nEND:VCALENDAR\r\n")).toBe(true);
    expect(ics.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const line of ics.split("\r\n")) expect(bytes(line), line).toBeLessThanOrEqual(75);
    const text = unfold(ics);
    expect(text).toContain("DTSTAMP:20250101T000000Z\r\n");
    const uids = [...text.matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
    expect(new Set(uids).size).toBe(uids.length);
    expect(uids.length).toBeGreaterThan(0);
    // An all-day event ends the next day (DTEND is exclusive).
    expect(text).toContain("DTSTART;VALUE=DATE:20250202\r\nDTEND;VALUE=DATE:20250203\r\n");
  });

  it("escapes the customer's tool name, so it cannot add a line or a property", () => {
    const hostile = "A;B,C\\D\r\nEND:VCALENDAR\r\nATTACH:http://x\u0007";
    const ics = calendarFile(sectionsFor("H1"), hostile, NOW)!;
    const text = unfold(ics);
    expect(text).toContain("A\\;B\\,C\\\\D\\nEND:VCALENDAR\\nATTACH:http://x");
    expect(text).not.toContain("\u0007");
    expect(text.match(/^END:VCALENDAR\r$/gm)).toHaveLength(1);
    expect(text).not.toMatch(/^ATTACH/m);
  });
});
