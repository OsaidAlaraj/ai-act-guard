import { describe, expect, it } from "vitest";
import { PROVISIONS_2026_11 } from "../knowledge/aia-2026-11";
import { FULL_FACTS } from "./facts";
import { runFull } from "./assessment";
import { evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";

const question = (id: string) => FULL_FACTS.find((f) => f.id === id)!;
const label = (id: string, value: string) =>
  question(id).options.find((o) => o.value === value)!.label;

describe("fixes from the 2026-12-25 legal research", () => {
  it("holds the safety component definition and words the question after it (Article 3(14))", () => {
    const provision = PROVISIONS_2026_11.find((p) => p.id === "AIA-Art3-14");
    expect(provision?.text).toContain("fulfils a safety function");
    expect(question("productRoute").help).toContain("prevent or reduce risks");
    expect(question("productRoute").help).toContain("property");
  });

  it("counts those acting for a public body", () => {
    expect(label("annexArea", "public-benefits")).toContain("acting for one");
    expect(label("publicSector", "public-service")).toContain("not on a public body");
  });

  it("does not call emotion recognition 'not high-risk' when no area was chosen", () => {
    const base = FULL_SCENARIOS.find((s) => s.facts.emotionOrBiometric === "yes")!.facts;
    const facts = { ...base, hiringUse: "no", otherAnnexIII: "no", p5Emotion: "no" };
    const run = runFull(facts);
    const classification = run.result.obligations.find((o) => o.ruleId === "6-2");
    expect(classification?.verdict).toBe("cannot-tell");
    expect(run.result.review.level).toBe("lawyer");
  });

  it.each([
    { emotionOrBiometric: "yes", otherAnnexIII: "product", productRoute: "none" },
    { emotionOrBiometric: "no", p5Emotion: "yes" },
    { emotionOrBiometric: "no", p5Biometric: "sensitive" },
    { emotionOrBiometric: "no", p5Biometric: "remote-id" },
    { emotionOrBiometric: "unknown" },
  ])("does not call it 'not high-risk' on %o", (extra) => {
    const base = FULL_SCENARIOS.find((s) => s.facts.emotionOrBiometric === "yes")!.facts;
    const quiet = { p5Emotion: "no", p5Biometric: "no", hiringUse: "no", otherAnnexIII: "no" };
    const found = evaluateFullRules({ ...base, ...quiet, ...extra }).find(
      (o) => o.ruleId === "6-2",
    )!;
    expect(found.verdict).toBe("cannot-tell");
    expect(found.citations).toContain("AIA-AnnexIII-1");
  });
});
