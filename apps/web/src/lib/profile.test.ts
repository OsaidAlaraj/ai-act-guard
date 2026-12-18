import { FULL_FACTS } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { EMPTY_FLOW, answer } from "./flow";
import { NOT_ON_PROFILE, PROFILE_ROWS, profile } from "./profile";

const hint = { factId: "writesOwnText", value: "generates", quote: "writes new answers" };
const flow = { ...EMPTY_FLOW, started: true, company: "Northstar", tool: "Reply" };

describe("profile", () => {
  it("places every fact on the card or says why not", () => {
    const placed = [...Object.keys(PROFILE_ROWS), ...Object.keys(NOT_ON_PROFILE)];
    const screened = FULL_FACTS.filter((f) => f.step === "prohibited").map((f) => f.id);
    expect([...placed, ...screened].sort()).toEqual(FULL_FACTS.map((f) => f.id).sort());
  });

  it("starts empty and fills in as answers land", () => {
    expect(profile(flow)).toEqual({ company: [], tool: [] });
    const next = answer(flow, "usesAi", "yes");
    expect(profile(next).tool).toEqual([
      { id: "usesAi", label: "Uses AI", value: "Yes, it uses AI", state: "answered" },
    ]);
  });

  it("marks a suggestion as unconfirmed until it is answered", () => {
    expect(profile({ ...flow, hints: [hint] }).tool).toEqual([
      expect.objectContaining({ id: "writesOwnText", state: "suggested" }),
    ]);
  });

  it("drops a suggestion for a question the finished flow never asked (J13)", () => {
    const done = { ...answer(flow, "usesAi", "no"), hints: [hint] };
    expect(profile(done).tool.map((r) => r.id)).toEqual(["usesAi"]);
  });

  it("marks I don’t know, and sums the banned-use screen in one row", () => {
    let next = answer(answer(flow, "usesAi", "yes"), "euLink", "unknown");
    next = answer(next, "scopeExclusion", "none");
    expect(profile(next).company[0]).toMatchObject({ id: "euLink", state: "unsure" });
    for (const fact of FULL_FACTS.filter((f) => f.step === "prohibited")) {
      next = answer(next, fact.id, "no");
    }
    expect(profile(next).tool.find((r) => r.id.startsWith("p5"))?.value).toBe("None ticked");
  });
});
