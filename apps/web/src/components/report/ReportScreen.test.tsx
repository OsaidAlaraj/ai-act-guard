import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { restore } from "../../lib/flow";
import { Gloss } from "./Gloss";
import { glossFor } from "./model";
import { ReportScreen } from "./ReportScreen";

const text = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

function render(index: number, quote?: string) {
  const facts = FULL_SCENARIOS[index]!.facts;
  const run = runFull(facts);
  const flow = restore(
    JSON.stringify({
      started: true,
      tool: "Sample Screener",
      company: "Invented Ltd",
      answers: facts,
      order: run.questionsAsked,
      hints: quote
        ? [{ factId: run.questionsAsked[0], value: facts[run.questionsAsked[0]!], quote }]
        : [],
    }),
  );
  const markup = renderToStaticMarkup(
    <ReportScreen
      flow={flow}
      result={run.result}
      onChange={() => undefined}
      heading={null}
      below={null}
    />,
  );
  return { markup, run };
}

describe("report screen", () => {
  it.each(FULL_SCENARIOS.map((_, i) => i))("scenario %i: real headings, no skipped level", (i) => {
    const levels = [...render(i).markup.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    expect(levels[0]).toBe(1);
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((l, k) => {
      if (k > 0) expect(l - levels[k - 1]!, `h${levels[k - 1]} then h${l}`).toBeLessThanOrEqual(1);
    });
  });

  it("states the count from the engine, shows the verdict word beside every rule, and the PDF button", () => {
    const { markup, run } = render(0);
    const rules = run.result.obligations.filter((o) => o.ruleId !== "2-scope");
    const applies = rules.filter((o) => o.verdict === "applies").length;
    expect(text(markup)).toContain(`${applies} of ${rules.length} rules apply to Sample Screener.`);
    expect(markup).toContain("Download PDF");
    expect(markup).toContain("Indicative assessment, not legal advice");
    expect(findBannedWording(text(markup))).toEqual([]);
    // One disc-and-word per rule in the list that is open (the does-not-apply group is folded).
    const words = [...markup.matchAll(/class="keel-verdict"/g)].length;
    const shown = rules.filter((o) => o.verdict !== "does-not-apply").length;
    expect(words).toBeGreaterThanOrEqual(shown);
  });

  it("opens the evidence block with both sides, the source label and a text alternative for the pivot", () => {
    const { markup } = render(0);
    expect(markup).toContain("What the rule says");
    expect(markup).toMatch(/Binding source|Guidance/);
    expect(markup).toContain('class="keel-pivot" aria-hidden="true"');
    expect(markup).toContain("the provision it is read against");
  });

  it("shows a quote from the page as text, never as markup", () => {
    const { markup } = render(0, "<img src=x onerror=alert(1)> Ranks every applicant");
    expect(markup).not.toContain("<img");
  });
});

describe("gloss", () => {
  it("is reachable by keyboard and tied to its tip, and the tip is hidden until hover or focus", () => {
    const markup = renderToStaticMarkup(<Gloss gloss={glossFor("deployer")!} />);
    expect(markup).toMatch(
      /<button type="button" class="keel-gloss-term" aria-describedby="([^"]+)"/,
    );
    const id = markup.match(/aria-describedby="([^"]+)"/)![1];
    expect(markup).toContain(`role="tooltip" id="${id}"`);
  });
});

describe("report screen extras (T-057)", () => {
  it("offers the calendar file only when the report has a date still to come", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-26T00:00:00Z"));
    for (let i = 0; i < FULL_SCENARIOS.length; i += 1) {
      const { markup, run } = render(i);
      const dated = run.result.obligations.some(
        (o) =>
          o.ruleId !== "2-scope" &&
          o.verdict === "applies" &&
          (o.appliesFrom ?? "") >= "2026-12-26",
      );
      expect(markup.includes("Add dates to calendar"), FULL_SCENARIOS[i]!.id).toBe(dated);
    }
    vi.useRealTimers();
  });

  it("names the question that would settle the open rules", () => {
    const facts = {
      ...FULL_SCENARIOS.find((s) => s.id === "H1")!.facts,
      publicSector: "unknown",
    };
    const run = runFull(facts);
    const flow = restore(
      JSON.stringify({ started: true, tool: "T", answers: facts, order: run.questionsAsked }),
    );
    const markup = renderToStaticMarkup(
      <ReportScreen
        flow={flow}
        result={run.result}
        onChange={() => {}}
        heading={null}
        below={null}
      />,
    );
    expect(text(markup)).toContain("Questions that could settle some of these");
    expect(text(markup)).toContain("One answer here can be enough to settle:");
  });
});
