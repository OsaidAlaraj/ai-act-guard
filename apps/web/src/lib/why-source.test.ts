import { FULL_FACTS, PROVISIONS_2026_11 } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { sourceKind, whySource } from "./why-source";

describe("whySource", () => {
  it("resolves every Article a question explanation names to a knowledge-base provision", () => {
    let named = 0;
    for (const fact of FULL_FACTS) {
      if (!/Article (\d+)/.test(fact.why)) {
        expect(whySource(fact)).toBeUndefined();
        continue;
      }
      named += 1;
      const found = whySource(fact);
      expect(found, fact.id).toBeDefined();
      expect(PROVISIONS_2026_11).toContain(found);
    }
    expect(named).toBeGreaterThan(5);
  });

  it("labels a source by the knowledge base's own binding flag, both ways", () => {
    expect(sourceKind({ binding: true })).toBe("Binding");
    expect(sourceKind({ binding: false })).toBe("Guidance");
  });
});
