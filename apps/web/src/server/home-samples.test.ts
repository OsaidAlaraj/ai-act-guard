// The front page's sample windows are built from the engine; this holds them to it.
import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { homeSamples } from "./home-samples";
import { sampleSections } from "./sample-report";

describe("front page samples", () => {
  const { heroVerdicts, story } = homeSamples(new Date("2026-12-19T00:00:00Z"));

  it("counts the hero card as the sample PDF's report does", () => {
    // The report lists one item per rule; the first says whether the Act reaches the tool at all.
    const [, ...rules] = sampleSections().find((section) => section.id === "verdicts")!.blocks;
    const headings = rules.map((block) => (block.type === "item" ? block.heading : ""));
    for (const [verdict, word] of [
      ["applies", "Applies:"],
      ["cannot-tell", "Can’t tell yet:"],
      ["does-not-apply", "Does not apply:"],
    ]) {
      expect(heroVerdicts.filter((v) => v === verdict)).toHaveLength(
        headings.filter((h) => h.startsWith(word!)).length,
      );
    }
  });

  it("opens on a rule that applies, with the page's quote and a binding provision", () => {
    expect(story.headline).toBe(
      `${story.applies.length} of ${story.verdicts.length} rules apply to ScreenWise.`,
    );
    expect(story.applies.filter((r) => r.note)).toHaveLength(1);
    expect(story.evidence.quote).not.toBe("");
    expect(story.evidence.source.binding).toBe(true);
    expect(story.tasks.length).toBeGreaterThan(0);
  });

  it("prints no banned wording", () => {
    expect(findBannedWording(JSON.stringify(story))).toEqual([]);
  });
});
