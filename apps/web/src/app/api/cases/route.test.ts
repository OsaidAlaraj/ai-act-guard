// A case reaches the experts only when the person sends it (owner, 2026-12-29).
import { caseStore, openLocalDb } from "@aag/db";
import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { POST } from "./route";

const db = openLocalDb();
(globalThis as { aagDb?: unknown }).aagDb = db;

const { facts } = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level !== "automatic")!;

const post = (check: string, extra: object) =>
  POST(
    new Request("http://x/api/cases", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        started: true,
        company: "Northstar",
        tool: "Screener",
        order: runFull(facts).questionsAsked,
        answers: facts,
        check,
        ...extra,
      }),
    }),
  );

describe("POST /api/cases", () => {
  it("opens no case until the person sends it", async () => {
    const store = caseStore(await db);
    const check = "3f1c2b9a-5d4e-4c8f-9a1b-2c3d4e5f6a7b";
    const id = check.replaceAll("-", "");

    expect((await post(check, {})).status).toBe(400);
    expect(await store.get(id)).toBeFalsy();

    expect((await post(check, { send: true })).status).toBe(200);
    expect(await store.get(id)).toBeTruthy();

    // Once sent, a later answer change still reaches the case the person asked for.
    expect((await post(check, {})).status).toBe(200);
  });
});
