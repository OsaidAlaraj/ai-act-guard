import { describe, expect, it } from "vitest";
import { runFull } from "./full/assessment";
import { FULL_RULES } from "./full/rules";
import { FULL_SCENARIOS } from "./full/scenarios";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { findBannedWording } from "./legal-test";
import { REPORT_SECTIONS, blockText, buildReport, type Block, type ReportInput } from "./report";

const reportFor = (id: string, extra: Partial<ReportInput> = {}) => {
  const scenario = FULL_SCENARIOS.find((s) => s.id === id)!;
  return buildReport({
    company: "Northstar",
    tool: "Screener",
    link: "",
    answers: scenario.facts,
    hints: [],
    disagreed: [],
    model: "",
    result: runFull(scenario.facts).result,
    date: "2026-12-14",
    ruleTitle: (rule) => `Rule ${rule}`,
    ...extra,
  });
};

const words = (block: Block) =>
  block.type === "item" ? [block.heading, ...block.lines].join(" ") : blockText(block);
const sectionText = (report: ReturnType<typeof reportFor>, id: string) =>
  report
    .find((s) => s.id === id)!
    .blocks.map(words)
    .join(" ");

describe("buildReport", () => {
  it("has every section, in order and never empty, for every scenario", () => {
    for (const { id } of FULL_SCENARIOS) {
      const report = reportFor(id);
      expect(report.map((s) => s.id)).toEqual(REPORT_SECTIONS.map((s) => s.id));
      for (const section of report) expect(section.blocks.length, section.id).toBeGreaterThan(0);
    }
  });

  it("names the model that read the text, or says none did (D5.11)", () => {
    const small = (model: string) => sectionText(reportFor("H1", { model }), "smallprint");
    expect(small("ollama:qwen2.5:7b")).toContain("Model used: ollama:qwen2.5:7b");
    expect(small("")).toContain("Model used: none");
  });

  it("never uses banned wording", () => {
    for (const { id } of FULL_SCENARIOS) {
      const all = reportFor(id).flatMap((s) => s.blocks.map(words));
      expect(findBannedWording(all.join("\n")), id).toEqual([]);
    }
  });

  it("cites only provisions the knowledge base holds, and every verdict cites one", () => {
    const known = new Set(PROVISIONS_2026_11.map((p) => p.id));
    for (const { id } of FULL_SCENARIOS) {
      const verdicts = reportFor(id).find((s) => s.id === "verdicts")!.blocks;
      expect(verdicts).toHaveLength(FULL_RULES.length);
      for (const block of verdicts) {
        if (block.type !== "item") throw new Error("a verdict is an item");
        expect(block.sources!.length).toBeGreaterThan(0);
        for (const source of block.sources!) expect(known.has(source), source).toBe(true);
      }
    }
  });

  it("gives a task with who, when and effort for each duty that applies", () => {
    const { result } = runFull(FULL_SCENARIOS.find((s) => s.id === "H1")!.facts);
    const next = reportFor("H1").find((s) => s.id === "next")!.blocks;
    const duties = result.obligations.filter(
      (o) => o.verdict === "applies" && o.ruleId !== "2-scope",
    );
    const [first, ...tasks] = next;
    expect(words(first!)).toContain("have a lawyer check this");
    expect(tasks).toHaveLength(duties.length);
    for (const block of tasks) {
      expect(words(block)).toMatch(/Who: .+ By when: .+ Rough effort: /);
    }
  });

  it("says what would change a verdict", () => {
    expect(sectionText(reportFor("H1"), "changes")).toContain("Does not apply: ");
  });

  it("records a contradiction, and leaves out a suggestion for a question never asked", () => {
    const hints = [
      { factId: "usesAi", value: "no", quote: "only fixed rules" },
      { factId: "trainsModels", value: "yes", quote: "trained on past hires" },
    ];
    const report = reportFor("H1", { hints });
    expect(sectionText(report, "missing")).toContain("only fixed rules");
    const all = report.flatMap((s) => s.blocks.map(words)).join(" ");
    expect(all).not.toContain("trained on past hires");
    expect(sectionText(report, "persona")).not.toContain("only fixed rules");
  });

  it("drafts a vendor message only where there are questions", () => {
    expect(reportFor("H1").find((s) => s.id === "vendor")!.blocks[0]!.type).toBe("copy");
    for (const { id, facts } of FULL_SCENARIOS) {
      const asks = runFull(facts).result.obligations.some((o) => o.vendorQuestion);
      const blocks = reportFor(id).find((s) => s.id === "vendor")!.blocks;
      expect(blocks[0]?.type === "copy", id).toBe(asks);
    }
  });
});

describe("statements the report makes (T-028)", () => {
  it("says every shown result is recorded in a log, not that it is not kept", () => {
    const small = sectionText(reportFor("H1"), "smallprint");
    expect(small).toContain("Every result shown is recorded");
    expect(small).toMatch(/page address and any quoted words, in a log/);
    expect(small).not.toContain("does not keep");
  });

  it("puts the 2027 rule to a lawyer as the first task, with the duties under it", () => {
    const answers = {
      ...FULL_SCENARIOS.find((s) => s.id === "H1")!.facts,
      onMarketHighRisk: "yes-unchanged",
      publicSector: "no",
    };
    const extra = { answers, result: runFull(answers).result };
    const next = reportFor("H1", extra)
      .find((s) => s.id === "next")!
      .blocks.map(words);
    const task = next.find((t) => t.startsWith("1. "))!;
    expect(task).toContain("Ask a lawyer whether the 2027 rule covers you");
    expect(task).toContain("By when: now");
    expect(task).toContain("Rule Art26");
    expect(sectionText(reportFor("H1"), "next")).not.toContain("2027 rule covers you");
  });
});

describe("readings that disagreed (J1)", () => {
  it("lists only a disagreement on a question answered I don't know", () => {
    const answers = { ...FULL_SCENARIOS.find((s) => s.id === "H1")!.facts, profiling: "unknown" };
    const extra = {
      answers,
      result: runFull(answers).result,
      disagreed: ["profiling", "trainsModels"],
    };
    const missing = sectionText(reportFor("H1", extra), "missing");
    expect(missing.match(/readings of your text disagreed/g)).toHaveLength(1);
  });
});
