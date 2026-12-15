import { messageStore, openLocalDb } from "@aag/db";
import { describe, expect, it } from "vitest";
import { database } from "../../../server/expert";
import { POST } from "./route";

(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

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
});
