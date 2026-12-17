import { FULL_SCENARIOS, REPORT_SECTIONS, findBannedWording, runFull } from "@aag/engine";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/report/route";
import { REPORTS_PER_VISITOR } from "./limit";
import { PDF_FOOTER, reportPdf } from "./report-pdf";
import { sampleSections } from "./sample-report";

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
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    const { text, totalPages } = await extractText(await getDocumentProxy(data));
    expect(totalPages).toBeGreaterThan(1);
    for (const page of text) expect(page).toContain(PDF_FOOTER);
    const all = text.join("\n");
    // "What would change this" is a long what-if list; it stays on screen and out of the paper copy.
    const LEFT_ON_SCREEN = new Set(["changes"]);
    for (const { id, title } of REPORT_SECTIONS)
      if (!LEFT_ON_SCREEN.has(id)) expect(all).toContain(title);
    expect(all).not.toContain("What would change this");
    expect(findBannedWording(all)).toEqual([]);
  });

  it("keeps the advice to ask an expert when no expert check is needed", async () => {
    const response = await reportPdf("Orchard Reply", sampleSections());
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
