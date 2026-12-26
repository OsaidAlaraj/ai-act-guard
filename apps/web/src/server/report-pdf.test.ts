import {
  buildReport,
  FULL_SCENARIOS,
  REPORT_SECTIONS,
  findBannedWording,
  runFull,
} from "@aag/engine";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/report/route";
import { restore } from "../lib/flow";
import { reportInput } from "../lib/report-input";
import { readable } from "../lib/report-view";
import { REPORTS_PER_VISITOR } from "./limit";
import { PDF_FOOTER, reportPdf } from "./report-pdf";

const scenario = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const flow = {
  started: true,
  company: "Northstar Hiring Ltd",
  tool: "CV Screener",
  order: runFull(scenario.facts).questionsAsked,
  answers: scenario.facts,
};

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://x/api/report", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
  );

describe("the report PDF", () => {
  it("holds every section and the disclaimer on every page, quickly", async () => {
    const started = Date.now();
    const response = await post(flow);
    const data = new Uint8Array(await response.arrayBuffer());
    // adr-001 sets 5 s. Measured alone (T-053, 2026-12-25): H1 1.7 to 2.5 s for 17 pages, H3 3.7 s for
    // 27 pages; a busy parallel run adds a few seconds. 8 s is a ceiling for that noise, not a new
    // limit: whether the ADR's 5 s stands is the owner's decision (ticket T-053, Decisions).
    expect(Date.now() - started).toBeLessThan(8_000);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    const { text, totalPages } = await extractText(await getDocumentProxy(data));
    expect(totalPages).toBeGreaterThan(1);
    for (const page of text) expect(page).toContain(PDF_FOOTER);
    const all = text.join("\n");
    // "What would change this" is a long what-if list, and the rules that apply are already in
    // full under Verdicts; both stay on screen only.
    const LEFT_ON_SCREEN = new Set(["changes", "rules"]);
    for (const { id, title } of REPORT_SECTIONS)
      if (!LEFT_ON_SCREEN.has(id)) expect(all).toContain(title);
    expect(all).not.toContain("What would change this");
    expect(findBannedWording(all)).toEqual([]);
  });

  it("says what each answer affected, and what that number means (T-057)", async () => {
    const all = await post(flow);
    const data = new Uint8Array(await all.arrayBuffer());
    const { text } = await extractText(await getDocumentProxy(data));
    const words = text.join(" ").replace(/\s+/g, " ");
    expect(words).toContain("every other answer stayed the same");
    expect(words).toMatch(/Changes the verdict of \d+ rules?\./);
  });

  it("shows every line of a next step, and no dangling separator when a line is missing", async () => {
    const facts = FULL_SCENARIOS.find((s) => s.id === "H2")!.facts;
    const run = runFull(facts);
    const input = reportInput(
      restore(JSON.stringify({ ...flow, answers: facts, order: run.questionsAsked })),
      run.result,
      "2026-12-18",
    );
    const sections = buildReport(input);
    const response = await reportPdf("Northstar Reply", sections);
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(response)));
    const all = text.join("\n").replace(/[ \t]+/g, " ");
    // Every line of every numbered step, whatever its label, reaches the paper.
    const steps = readable(sections)
      .find((s) => s.id === "next")!
      .blocks.filter((b) => b.type === "item" && /^\d+\./.test(b.heading));
    expect(steps.length).toBeGreaterThan(0);
    for (const b of steps) {
      if (b.type !== "item") continue;
      for (const line of b.lines) {
        const value = line.replace(/^[^:]+:\s*/, "").split(" (")[0]!;
        expect(all.replace(/\s+/g, " "), line).toContain(value.slice(0, 40));
      }
    }
    expect(all).not.toMatch(/ ·\s*(\n|$)/);
  });

  it("keeps the advice to ask an expert when no expert check is needed", async () => {
    // H7: nothing high-risk and nothing open, so no expert check.
    const quiet = FULL_SCENARIOS.find((s) => s.id === "H7")!.facts;
    const sections = buildReport(
      reportInput(
        restore(JSON.stringify({ ...flow, answers: quiet, order: runFull(quiet).questionsAsked })),
        runFull(quiet).result,
        "2026-12-15",
      ),
    );
    const response = await reportPdf("Orchard Reply", sections);
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(response)));
    expect(text.join(" ").replace(/\s+/g, " ")).toContain("Talk to an expert if anything here");
  });

  it("refuses unfinished answers and other sites", async () => {
    expect((await post({ ...flow, order: ["usesAi"] })).status).toBe(400);
    expect((await post(flow, { "sec-fetch-site": "cross-site" })).status).toBe(403);
  });

  it("stops one visitor after too many reports, and not another", async () => {
    vi.stubEnv("AAG_TRUSTED_IP_HEADER", "x-real-ip");
    // Unfinished answers are refused with 400 before any PDF is built, so the loop stays cheap.
    const from = async (ip: string) =>
      (await post({ ...flow, order: ["usesAi"] }, { "x-real-ip": ip })).status;
    for (let i = 0; i < REPORTS_PER_VISITOR; i += 1) expect(await from("10.0.0.1")).toBe(400);
    expect(await from("10.0.0.1")).toBe(429);
    expect(await from("10.0.0.2")).toBe(400);
    vi.stubEnv("AAG_TRUSTED_IP_HEADER", "");
  });
});
