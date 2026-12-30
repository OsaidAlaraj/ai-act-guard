// The result screen holds what the report screen held: the count from the engine, real headings,
// text never markup, guidance on every to-do, and a vendor list that never turns into a score.
import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { restore } from "../lib/flow";
import { checklistOf, tasksOf } from "./report/model";
import { Result, Todos, Vendor } from "./ResultScreen";

const text = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;|&#39;/g, "’")
    .replace(/\s+/g, " ")
    .trim();

function build(index: number, over: { company?: string; quote?: string; facts?: object } = {}) {
  const facts = { ...FULL_SCENARIOS[index]!.facts, ...over.facts };
  const run = runFull(facts);
  const first = run.questionsAsked[0]!;
  const flow = restore(
    JSON.stringify({
      started: true,
      tool: "Sample Screener",
      company: over.company ?? "Invented Ltd",
      answers: facts,
      order: run.questionsAsked,
      hints: over.quote
        ? [{ factId: first, value: facts[first as keyof typeof facts], quote: over.quote }]
        : [],
    }),
  );
  return { flow, result: run.result, run };
}
const screen = (b: ReturnType<typeof build>) =>
  renderToStaticMarkup(
    <Result
      flow={b.flow}
      result={b.result}
      check="test-check"
      onChange={() => undefined}
      onBack={() => undefined}
      onAsked={() => undefined}
    />,
  );
const all = FULL_SCENARIOS.map((_, i) => i);

describe("result screen", () => {
  it.each(all)("scenario %i: real headings, no skipped level", (i) => {
    const levels = [...screen(build(i)).matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    expect(levels[0]).toBe(1);
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((l, k) => {
      if (k > 0) expect(l - levels[k - 1]!, `h${levels[k - 1]} then h${l}`).toBeLessThanOrEqual(1);
    });
  });

  it("states the count from the engine, and has the PDF button and the disclaimer", () => {
    const b = build(0);
    const markup = screen(b);
    const rules = b.result.obligations.filter((o) => o.ruleId !== "2-scope");
    const applies = rules.filter((o) => o.verdict === "applies").length;
    expect(text(markup)).toContain(`${applies} of ${rules.length} rules apply to Sample Screener.`);
    expect(markup).toContain("Download PDF");
    expect(markup).toContain("Indicative assessment, not legal advice");
    expect(findBannedWording(text(markup))).toEqual([]);
  });

  it("opens the evidence with both sides and a source label", () => {
    const markup = screen(build(0));
    expect(markup).toContain("What the rule says");
    expect(markup).toMatch(/Binding source|Guidance/);
  });

  it("shows a quote from the page as text, never as markup", () => {
    const markup = screen(
      build(0, { quote: "<img src=x onerror=alert(1)> Ranks every applicant" }),
    );
    expect(markup).not.toContain("<img");
  });

  it("offers the calendar file only when the report has a date still to come", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-26T00:00:00Z"));
    for (const i of all) {
      const b = build(i);
      const dated = b.result.obligations.some(
        (o) =>
          o.ruleId !== "2-scope" &&
          o.verdict === "applies" &&
          (o.appliesFrom ?? "") >= "2026-12-26",
      );
      expect(screen(b).includes("Add dates to calendar"), FULL_SCENARIOS[i]!.id).toBe(dated);
    }
    vi.useRealTimers();
  });

  it("names the question that would settle the open rules", () => {
    const b = build(
      FULL_SCENARIOS.findIndex((s) => s.id === "H1"),
      { facts: { publicSector: "unknown" } },
    );
    expect(text(screen(b))).toContain("Questions that could settle some of these");
  });
});

describe("to-do guidance on screen", () => {
  it.each(all)("scenario %i: every step carries a guide, and it reads cleanly", (i) => {
    const { flow, result } = build(i);
    const tasks = tasksOf(flow, result);
    const markup = renderToStaticMarkup(<Todos flow={flow} tasks={tasks} open={false} />);
    // Every to-do has its own "Get help" button and its own "How to do this" fold.
    expect([...markup.matchAll(/How to do this/g)]).toHaveLength(tasks.length);
    expect([...markup.matchAll(/>Get help</g)]).toHaveLength(tasks.length);
    for (const t of tasks) expect(t.guide, `step without a guide: ${t.title}`).toBeDefined();
    expect(findBannedWording(text(markup))).toEqual([]);
  });

  it("shows a template's text as text, never as markup", () => {
    const { flow, result } = build(0, { company: "<img src=x onerror=alert(1)> Ltd" });
    const tasks = tasksOf(flow, result).filter((t) => t.templates.length > 0);
    expect(tasks.length).toBeGreaterThan(0);
    const markup = renderToStaticMarkup(<Todos flow={flow} tasks={tasks} open={false} />);
    expect(markup).not.toContain("<img");
  });
});

describe("vendor checklist on screen", () => {
  it("has three radios per question and shows only the customer's own answer", () => {
    const { flow, result } = build(0);
    const view = checklistOf(flow, result);
    expect(view.lists.length).toBeGreaterThan(0);
    const first = view.lists[0]!.items[0]!;
    const markup = renderToStaticMarkup(
      <Vendor
        flow={flow}
        result={result}
        answers={{ [first.id]: "partial" }}
        onAnswer={() => undefined}
        stored
      />,
    );
    const items = view.lists.reduce((n, l) => n + l.items.length, 0);
    expect([...markup.matchAll(/type="radio"/g)]).toHaveLength(items * 3);
    expect([...markup.matchAll(/checked=""/g)]).toHaveLength(1);
    expect([...markup.matchAll(/<fieldset/g)]).toHaveLength(items);
    const words = text(markup);
    expect(words).not.toMatch(/%|\bscore|\bcompleteness/i);
    expect(findBannedWording(words)).toEqual([]);
  });

  it("says out loud when an answer could not be saved, and nothing when it could", () => {
    const { flow, result } = build(0);
    const render = (stored: boolean) =>
      text(
        renderToStaticMarkup(
          <Vendor
            flow={flow}
            result={result}
            answers={{}}
            onAnswer={() => undefined}
            stored={stored}
          />,
        ),
      );
    expect(render(false)).toContain("could not be saved in this browser");
    expect(render(true)).not.toContain("could not be saved");
  });
});
