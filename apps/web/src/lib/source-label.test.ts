import { PROVISIONS_2026_11, findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { sourceLabel } from "./source-label";

describe("how a source is named on screen and in the PDF", () => {
  it("shows the article or annex alone, never the official heading", () => {
    expect(sourceLabel("Article 50(1): AI systems that interact")).toBe("Article 50(1)");
    expect(sourceLabel("Annex III, point 5: Access to services")).toBe("Annex III, point 5");
    expect(sourceLabel("Commission guidelines")).toBe("Commission guidelines");
  });

  it("no source label contains banned wording, whichever provision is cited", () => {
    // Official headings such as "Conformity assessment" and "CE marking" are in the titles.
    const raw = PROVISIONS_2026_11.filter((p) => findBannedWording(p.title).length > 0);
    expect(raw.length).toBeGreaterThan(0);
    for (const p of PROVISIONS_2026_11) {
      expect(findBannedWording(sourceLabel(p.title)), p.id).toEqual([]);
    }
  });
});
