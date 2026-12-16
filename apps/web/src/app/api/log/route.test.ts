import { logStore, openLocalDb } from "@aag/db";
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { database } from "../../../server/expert";
import { POST } from "./route";

// The app keeps one database per process; the test gives it one in memory, never a folder.
(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

const flowOf = (level: "automatic" | "escalated", company = "Northstar") => {
  const { facts } = FULL_SCENARIOS.find(
    (s) => (runFull(s.facts).result.review.level === "automatic") === (level === "automatic"),
  )!;
  return {
    started: true,
    company,
    tool: "Screener",
    order: runFull(facts).questionsAsked,
    answers: facts,
  };
};

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://x/api/log", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("the assessment log", () => {
  it("records every finished result, automatic or not, once, and counts a repeat", async () => {
    const store = logStore(await database());
    expect((await post(flowOf("automatic", "Auto Co"))).status).toBe(200);
    expect((await post(flowOf("escalated", "Escalated Co"))).status).toBe(200);
    expect((await post(flowOf("escalated", "Escalated Co"))).status).toBe(200);
    const rows = await store.list();
    const auto = rows.find((r) => r.company === "Auto Co")!;
    const escalated = rows.find((r) => r.company === "Escalated Co")!;
    expect(auto).toMatchObject({ level: "automatic", seen: 1 });
    expect(auto.applies + auto.cannotTell + auto.doesNotApply).toBeGreaterThan(0);
    expect(escalated.seen).toBe(2);
    expect(escalated.level).not.toBe("automatic");
  });

  it("refuses other sites, a body that is not a finished result, and a wrong type", async () => {
    expect((await post(flowOf("automatic"), { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await post({ ...flowOf("automatic"), order: ["usesAi"] })).status).toBe(400);
    expect((await post("not json")).status).toBe(400);
    const odd = await POST(new Request("http://x/api/log", { method: "POST", body: "{}" }));
    expect(odd.status).toBe(403);
  });
});
