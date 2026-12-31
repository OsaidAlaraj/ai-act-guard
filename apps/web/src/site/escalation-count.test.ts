// The public page states how many escalation rules there are; the engine is the source of that.
import { ESCALATION_RULES } from "@aag/engine";
import { describe, expect, test } from "vitest";
import { HOME_DEFAULTS } from "./defaults";

describe("the number of escalation rules on the front page", () => {
  test("every count of rules is the engine's own", () => {
    const said = // A number, then up to two words ("written", "Expert escalation"), then "rules".
      [...JSON.stringify(HOME_DEFAULTS).matchAll(/\b(\w+) (?:[A-Za-z]+ ){0,2}rules\b/g)]
        .map((m) => m[1]!)
        .filter((word) => /^\d+$|^(ten|eleven|twelve|thirteen|fourteen|fifteen)$/i.test(word));
    expect(said.length).toBeGreaterThan(0);
    expect(new Set(said)).toEqual(new Set([String(ESCALATION_RULES.length)]));
  });
});
