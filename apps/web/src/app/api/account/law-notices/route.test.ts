import { customerStore, noticeStore, openLocalDb } from "@aag/db";
import { afterEach, describe, expect, it, vi } from "vitest";
import { database } from "../../../../server/expert";
import { POST as unsubscribe } from "../unsubscribe/route";
import { POST } from "./route";

(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

const session = vi.hoisted(() => ({ customer: undefined as { id: string } | undefined }));
vi.mock("../../../../server/account", () => ({ currentCustomer: async () => session.customer }));

const post = (handler: typeof POST, body: string, headers: Record<string, string> = {}) =>
  handler(new Request("http://localhost/x", { method: "POST", headers, body }));
const open = () => {
  vi.stubEnv("CRON_SECRET", "a-secret-of-enough-length");
  vi.stubEnv("AAG_MAIL_TEST", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("AAG_SITE_URL", "http://localhost:3100");
};
const consent = async () => noticeStore(await database()).consent("c1");

afterEach(() => vi.unstubAllEnvs());

describe("the choice about law-change notices", () => {
  it("is the signed-in customer's only, from this site, and offered only when open", async () => {
    await customerStore(await database()).upsert("c1", "ada@example.test");
    session.customer = undefined;
    open();
    expect((await post(POST, "notices=on")).headers.get("location")).toBe("/account");
    session.customer = { id: "c1" };
    expect((await post(POST, "notices=on", { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(await consent()).toBe(false);

    vi.stubEnv("CRON_SECRET", "");
    expect((await post(POST, "notices=on")).status).toBe(404);
    expect(await consent()).toBe(false);

    open();
    expect((await post(POST, "notices=on")).headers.get("location")).toBe(
      "/account/settings?notices=on",
    );
    expect(await consent()).toBe(true);
    // An unticked box is no; saying no works even when sending is switched off.
    vi.stubEnv("CRON_SECRET", "");
    expect((await post(POST, "")).headers.get("location")).toBe("/account/settings?notices=off");
    expect(await consent()).toBe(false);
  });

  it("can be turned off with the link's token and no session", async () => {
    await customerStore(await database()).upsert("c1", "ada@example.test");
    const store = noticeStore(await database());
    await store.turnOn("c1", "draft", "unused");
    session.customer = undefined;
    const done = "/account/unsubscribe?done=1";
    const cross = await post(unsubscribe, "token=x", { "sec-fetch-site": "cross-site" });
    expect(cross.status).toBe(403);
    // A wrong token is answered the same way and changes nothing.
    expect((await post(unsubscribe, "token=wrong")).headers.get("location")).toBe(done);
    expect(await consent()).toBe(true);
    await store.turnOff("c1");
    await store.turnOn("c1", "draft");
    const person = await customerStore(await database()).find("ada@example.test");
    const token = `token=${person!.unsubscribeToken}`;
    expect((await post(unsubscribe, token)).headers.get("location")).toBe(done);
    expect(await consent()).toBe(false);
  });
});
