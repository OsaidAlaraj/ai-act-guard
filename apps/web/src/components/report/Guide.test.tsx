import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { restore } from "../../lib/flow";
import { ChecklistView, GuideView } from "./Guide";
import { checklistOf, tasksOf } from "./model";
import { Todo } from "./ReportScreen";

const text = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x27;|&#39;/g, "’")
    .replace(/\s+/g, " ")
    .trim();

function build(index: number, company = "Invented Ltd") {
  const facts = FULL_SCENARIOS[index]!.facts;
  const run = runFull(facts);
  const flow = restore(
    JSON.stringify({
      started: true,
      tool: "Sample Screener",
      company,
      answers: facts,
      order: run.questionsAsked,
      hints: [],
    }),
  );
  return { flow, result: run.result };
}

const all = FULL_SCENARIOS.map((_, i) => i);

describe("to-do guidance on screen", () => {
  it.each(all)("scenario %i: every step carries a guide, and each guide reads cleanly", (i) => {
    const { flow, result } = build(i);
    const tasks = tasksOf(flow, result);
    for (const t of tasks) {
      expect(t.guide, `step without a guide: ${t.title}`).toBeDefined();
      const markup = renderToStaticMarkup(
        <GuideView guide={t.guide!} templates={t.templates} open />,
      );
      const words = text(markup);
      expect(words).toContain("indicative estimate");
      expect(words).toContain("What to ask your vendor");
      expect(markup).toContain("<ol>");
      expect(markup).toContain("keel-cite");
      expect(findBannedWording(words), t.title).toEqual([]);
    }
  });

  it("shows a template's text as text, never as markup", () => {
    const { flow, result } = build(0, "<img src=x onerror=alert(1)> Ltd");
    const tasks = tasksOf(flow, result).filter((t) => t.templates.length > 0);
    expect(tasks.length).toBeGreaterThan(0);
    const markup = tasks
      .map((t) => renderToStaticMarkup(<GuideView guide={t.guide!} templates={t.templates} open />))
      .join("");
    expect(markup).not.toContain("<img");
    expect(markup).toContain("&lt;img");
  });

  it("keeps an empty slot for the Get help action inside every to-do card", () => {
    const { flow, result } = build(0);
    const tasks = tasksOf(flow, result);
    const markup = renderToStaticMarkup(<Todo tasks={tasks} open={false} />);
    expect([...markup.matchAll(/data-slot="get-help"/g)]).toHaveLength(tasks.length);
    expect([...markup.matchAll(/class="keel-guide"/g)]).toHaveLength(tasks.length);
  });
});

describe("vendor checklist on screen", () => {
  it("has three radios per question, in one group, and shows only the customer's own answer", () => {
    const { flow, result } = build(0);
    const view = checklistOf(flow, result);
    expect(view.lists.length).toBeGreaterThan(0);
    const first = view.lists[0]!.items[0]!;
    const markup = renderToStaticMarkup(
      <ChecklistView
        notes={view.notes}
        lists={view.lists}
        answers={{ [first.id]: "partial" }}
        onAnswer={() => undefined}
      />,
    );
    const items = view.lists.reduce((n, l) => n + l.items.length, 0);
    expect([...markup.matchAll(/type="radio"/g)]).toHaveLength(items * 3);
    expect([...markup.matchAll(/checked=""/g)]).toHaveLength(1);
    expect([...markup.matchAll(/<fieldset/g)]).toHaveLength(items);
    expect(markup).toContain("Clear answer");
    const words = text(markup);
    expect(words).not.toMatch(/%|\bscore|\bcompleteness|\d+ of \d+ answered/i);
    expect(findBannedWording(words)).toEqual([]);
  });

  it("says out loud when an answer could not be saved, and nothing when it could", () => {
    const { flow, result } = build(0);
    const view = checklistOf(flow, result);
    const render = (unsaved: boolean) =>
      text(
        renderToStaticMarkup(
          <ChecklistView
            notes={[]}
            lists={view.lists}
            answers={{}}
            onAnswer={() => undefined}
            unsaved={unsaved}
          />,
        ),
      );
    expect(render(true)).toContain("could not be saved in this browser");
    expect(render(false)).not.toContain("could not be saved");
  });

  it("says so when no vendor question comes up", () => {
    const markup = renderToStaticMarkup(
      <ChecklistView notes={[]} lists={[]} answers={{}} onAnswer={() => undefined} />,
    );
    expect(text(markup)).toContain("No vendor questions come up");
  });
});
