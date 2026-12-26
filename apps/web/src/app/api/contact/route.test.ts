import { messageStore, openLocalDb } from "@aag/db";
import { describe, expect, it, vi } from "vitest";
import { database } from "../../../server/expert";
import { POST } from "./route";

(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

const later: (() => unknown)[] = [];
vi.mock("next/server", () => ({ after: (task: () => unknown) => void later.push(task) }));

const send = (body: unknown, headers: Record<string, string> = {}) =>
  POST(
    new Request("http://x/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const note = { name: "Ada", email: "ada@example.test", kind: "A law firm", message: "Hello" };

describe("the contact form", () => {
  it("stores a message for the admin, and refuses one that is not a person's", async () => {
    const inbox = messageStore(await database());
    expect((await send(note)).status).toBe(200);
    expect((await inbox.list()).map((m) => [m.name, m.kind, m.body])).toEqual([
      ["Ada", "A law firm", "Hello"],
    ]);
    // Neighbours that must not get in: no message, a bad address, another site, not JSON, a script.
    expect((await send({ ...note, message: "  " })).status).toBe(400);
    expect((await send({ ...note, email: "not-an-address" })).status).toBe(400);
    expect((await send(note, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await send("not json")).status).toBe(400);
    expect((await send({ ...note, message: "x".repeat(3_001) })).status).toBe(400);
    expect((await send({ ...note, website: "http://spam.example" })).status).toBe(200);
    expect(await inbox.list()).toHaveLength(1);
  });

  it("answers the same when the owner's notice cannot be sent", async () => {
    vi.stubEnv("AAG_NOTICE_EMAIL", "owner@example.test");
    vi.stubEnv("BREVO_API_KEY", "test-key-not-real");
    vi.stubEnv("BREVO_SENDER_EMAIL", "keel@example.test");
    const fetch = vi.fn(async () => {
      throw new Error("down");
    });
    vi.stubGlobal("fetch", fetch);
    later.length = 0;
    const inbox = messageStore(await database());
    const before = (await inbox.list()).length;
    const response = await send(note);
    expect([response.status, await response.json()]).toEqual([200, { ok: true }]);
    expect(later).toHaveLength(1);
    await later[0]!();
    expect(fetch).toHaveBeenCalledOnce();
    expect(await inbox.list()).toHaveLength(before + 1);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});
