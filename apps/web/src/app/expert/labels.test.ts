import { ESCALATION_RULES } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { expertReason } from "./labels";

describe("reasons as an expert reads them", () => {
  it.each(ESCALATION_RULES.map((r) => r.reason))(
    "speaks about the customer, not to them: %s",
    (r) => {
      expect(expertReason(r)).not.toMatch(/\b(You|You’re|your|yours)\b/);
    },
  );
});
