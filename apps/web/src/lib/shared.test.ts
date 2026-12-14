import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { own, sentences, shared } from "./shared";

describe("shared", () => {
  it("loses no sentence, in any scenario", () => {
    let grouped = 0;
    for (const scenario of FULL_SCENARIOS) {
      const open = runFull(scenario.facts).result.obligations.filter(
        (o) => o.verdict === "cannot-tell",
      );
      const { tail } = shared(open);
      grouped += tail.length;
      for (const o of open) {
        const shown = [own(o.reason, tail), ...tail].join(" ");
        expect(shown, `${scenario.id} ${o.ruleId}`).toBe(sentences(o.reason).join(" "));
        expect(own(o.reason, tail)).not.toBe("");
      }
    }
    // Witness: at least one scenario had something to say once.
    expect(grouped).toBeGreaterThan(0);
  });
});
