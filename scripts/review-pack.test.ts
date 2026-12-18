import { readFileSync } from "node:fs";
import {
  FULL_SCENARIOS,
  FULL_RULES,
  findBannedWording,
  runFull,
} from "../packages/engine/src/index";
import { describe, expect, it } from "vitest";
import { buildReviewPack, reviewCases } from "./review-pack";

describe("the lawyer review pack", () => {
  const pack = buildReviewPack();

  it("is the committed file, so it never lags the rules (run scripts/gen-review-pack.ts)", () => {
    const written = readFileSync(new URL("../docs/lawyer-review-pack.md", import.meta.url), "utf8");
    expect(written.replace(/\r\n/g, "\n")).toBe(pack.replace(/\r\n/g, "\n"));
  });

  it("has every scripted scenario and every written case, derived from their sources", () => {
    for (const { id } of reviewCases()) expect(pack, id).toContain(`## ${id}:`);
    for (const { id } of FULL_SCENARIOS) expect(pack, id).toContain(`## ${id}:`);
  });

  it("says plainly that it is an AI draft and gives a way to agree or disagree", () => {
    expect(pack).toContain("AI draft, not reviewed");
    expect(pack).toContain("| Agree | Disagree | Comment |");
  });

  it("shows every rule that applies or is open, with its reason", () => {
    for (const entry of reviewCases()) {
      for (const o of runFull(entry.facts).result.obligations) {
        if (o.verdict !== "does-not-apply")
          expect(pack, `${entry.id} ${o.ruleId}`).toContain(o.reason.slice(0, 40));
      }
    }
    expect(FULL_RULES.length).toBeGreaterThan(0);
  });

  it("uses no banned wording in the product's own sentences", () => {
    for (const entry of reviewCases()) {
      for (const o of runFull(entry.facts).result.obligations) {
        expect(findBannedWording(o.reason), `${entry.id} ${o.ruleId}`).toEqual([]);
      }
    }
  });
});
