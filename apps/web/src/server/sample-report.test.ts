// J4: the card on the front page and the sample PDF are about the same tool and must agree.
import { evaluateFullRules, type FullRuleId } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { HOME_DEFAULTS } from "../site/defaults";
import { sampleFlow } from "../lib/sample-flow";

const ROWS: Record<string, FullRuleId> = {
  "Telling people they talk to AI": "50-1",
  "AI literacy for your staff": "Art4",
  "Telling people if it reads emotions": "50-3",
  "Banned practices": "5-1-a",
};
const WORDS = {
  applies: "Applies",
  "does-not-apply": "Doesn’t apply",
  "cannot-tell": "Can’t tell yet",
};

describe("sample card on the front page", () => {
  it("states the verdicts of the sample report", () => {
    const found = evaluateFullRules(sampleFlow().answers);
    for (const row of HOME_DEFAULTS.hero.sampleRows) {
      const verdict = found.find((o) => o.ruleId === ROWS[row.label])!.verdict;
      expect(row.verdict, row.label).toBe(WORDS[verdict]);
    }
  });
});
