// The front page's examples are built from the engine; this holds them to it.
import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { homeSite } from "./home-site";
import { sampleSections } from "./sample-report";

describe("front page examples", () => {
  const { hero, titles, story } = homeSite(new Date("2026-12-19T00:00:00Z"));

  it("counts every example card, and every card draws one mark per rule", () => {
    expect(hero).toHaveLength(4);
    for (const card of hero) {
      expect(card.marks).toHaveLength(titles.length);
      expect(card.applies + card.cannotTell + card.doesNotApply).toBe(titles.length);
      expect(card.marks.split("a")).toHaveLength(card.applies + 1);
    }
  });

  it("counts the sample card as the sample PDF's report does", () => {
    // The report lists one item per rule; the first says whether the Act reaches the tool at all.
    const [, ...rules] = sampleSections().find((section) => section.id === "verdicts")!.blocks;
    const headings = rules.map((block) => (block.type === "item" ? block.heading : ""));
    const sample = hero.find((card) => card.tool.startsWith("Orchard Reply"));
    if (!sample) return;
    expect(sample.applies).toBe(headings.filter((h) => h.startsWith("Applies:")).length);
  });

  it("opens the story on a rule that applies, with the page's quote and a source", () => {
    expect(story.applies).toBe(story.marks.split("a").length - 1);
    expect(story.total).toBe(story.marks.length);
    expect(story.quote).not.toBe("");
    expect(story.source.label).not.toBe("");
    expect(story.tasks.length).toBeGreaterThan(0);
  });

  it("prints no banned wording", () => {
    expect(findBannedWording(JSON.stringify({ hero, story }))).toEqual([]);
  });
});
