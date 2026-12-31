import { messageStore, openLocalDb, staffStore } from "@aag/db";
import { describe, expect, it, vi } from "vitest";
import { database } from "../../../../server/expert";
import { INVITE_KIND } from "../../../../server/invite-request";
import { POST } from "./route";

(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

// Each request comes from its own address, so only the limit under test can refuse it.
vi.stubEnv("AAG_TRUSTED_IP_HEADER", "x-ip");
let n = 0;
const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://x/api/expert/invite-request", {
      method: "POST",
      headers: { "content-type": "application/json", "x-ip": `10.0.0.${++n}`, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const stored = async () =>
  (await messageStore(await database()).list()).filter((m) => m.kind === INVITE_KIND);

describe("requesting an invite to the expert area", () => {
  it("stores one request under its own kind, with hostile text kept as plain text", async () => {
    const hostile = `<img src=x onerror=alert(1)>`;
    const response = await send({
      email: "Maya@Example.test",
      name: hostile,
      note: "<script>x</script>",
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    const rows = await stored();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      email: "maya@example.test",
      name: hostile,
      body: "<script>x</script>",
    });
    // The same address asking again adds nothing.
    await send({ email: "maya@example.test" });
    expect(await stored()).toHaveLength(1);
  });

  it("answers the same for an address that is already an expert, and refuses the rest", async () => {
    await staffStore(await database()).add("known@example.test", "expert", "boss@example.test");
    const known = await send({ email: "known@example.test" });
    const stranger = await send({ email: "stranger@example.test" });
    expect([known.status, await known.json()]).toEqual([stranger.status, await stranger.json()]);
    expect((await send({ email: "not an address" })).status).toBe(400);
    expect(
      (await send({ email: "x@example.test" }, { "sec-fetch-site": "cross-site" })).status,
    ).toBe(403);
    expect((await send("not json")).status).toBe(400);
    expect((await send({ email: "x@example.test" }, { "content-type": "text/plain" })).status).toBe(
      403,
    );
  });

  it("tells a script that fills the hidden field it worked, and stores nothing", async () => {
    const before = (await stored()).length;
    const response = await send({ email: "bot@example.test", website: "http://spam.example" });
    expect([response.status, await response.json()]).toEqual([200, { ok: true }]);
    expect(await stored()).toHaveLength(before);
  });

  it("limits one address, and keeps the text short", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i += 1) codes.push((await send({ email: "busy@example.test" })).status);
    expect(codes).toEqual([200, 200, 200, 429]);
    await send({ email: "long@example.test", note: "n".repeat(900), name: "m".repeat(500) });
    const row = (await stored()).find((m) => m.email === "long@example.test")!;
    expect([row.body.length, row.name.length]).toEqual([300, 120]);
  });
});
