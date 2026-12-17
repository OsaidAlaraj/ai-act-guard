import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { samplePdf, sampleSections } from "./sample-report";

describe("the sample report", () => {
  it("is the tool's own report for an invented company, with no banned wording", async () => {
    const sections = sampleSections();
    expect(sections.length).toBeGreaterThan(3);
    const text = JSON.stringify(sections);
    expect(text).toContain("Orchard");
    expect(text).not.toContain("Northstar");
    expect(findBannedWording(text)).toEqual([]);
    const pdf = await samplePdf();
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
