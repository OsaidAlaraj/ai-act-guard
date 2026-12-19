import { FULL_SCENARIOS, findBannedWording, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { VERDICT_ORDER, VERDICT_WORD, countVerdicts, tallyText } from "./verdict";

/** Every verdict the engine produces on any scripted customer: the producer, not a typed list. */
const produced = [
  ...new Set(
    FULL_SCENARIOS.flatMap((s) => runFull(s.facts).result.obligations.map((o) => o.verdict)),
  ),
];

describe("verdict words", () => {
  it("has a word for every verdict the engine produces, and the order lists the same set", () => {
    expect(produced.length).toBeGreaterThanOrEqual(3);
    for (const verdict of produced) expect(VERDICT_WORD[verdict], verdict).toBeTruthy();
    expect([...VERDICT_ORDER].sort()).toEqual(Object.keys(VERDICT_WORD).sort());
    expect(new Set(produced)).toEqual(new Set(VERDICT_ORDER));
  });

  it("uses the three agreed words and nothing banned", () => {
    expect(VERDICT_WORD).toEqual({
      applies: "Applies",
      "cannot-tell": "Can’t tell yet",
      "does-not-apply": "Doesn’t apply",
    });
    expect(findBannedWording(Object.values(VERDICT_WORD).join(" "))).toEqual([]);
  });
});

describe("tally", () => {
  it("counts a list of verdicts", () => {
    const list = [
      ...Array(3).fill("applies"),
      ...Array(2).fill("cannot-tell"),
      ...Array(9).fill("does-not-apply"),
    ] as const;
    expect(countVerdicts(list)).toEqual({ applies: 3, "cannot-tell": 2, "does-not-apply": 9 });
  });

  it("writes counts as words, in the agreed order", () => {
    expect(tallyText({ applies: 3, "cannot-tell": 2, "does-not-apply": 9 })).toBe(
      "3 apply · 2 can’t tell yet · 9 don’t apply",
    );
  });

  it("keeps a zero count visible, so nothing is silently missing", () => {
    expect(tallyText({ applies: 0, "cannot-tell": 1, "does-not-apply": 0 })).toBe(
      "0 apply · 1 can’t tell yet · 0 don’t apply",
    );
  });

  it("counts every obligation of a real result, none lost", () => {
    for (const s of FULL_SCENARIOS) {
      const { obligations } = runFull(s.facts).result;
      const counts = countVerdicts(obligations.map((o) => o.verdict));
      expect(
        Object.values(counts).reduce((a, b) => a + b, 0),
        s.id,
      ).toBe(obligations.length);
    }
  });
});
