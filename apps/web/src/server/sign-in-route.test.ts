import { customerStore, openLocalDb } from "@aag/db";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/account/sign-in/route";
import { database } from "./expert";
import { testMailFor } from "./mail";

// The app keeps one database per process; the test gives it one in memory, never a folder.
(globalThis as { aagDb?: unknown }).aagDb = openLocalDb();

// `after` runs its work once the answer is out; here the test waits for it.
const later: Promise<unknown>[] = [];
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (work: () => unknown) => void later.push(Promise.resolve(work())),
}));

beforeAll(() => {
  process.env.AAG_MAIL_TEST = "1";
  process.env.AAG_SITE_URL = "http://localhost:3100";
});

const ask = async (email: unknown, ip = "10.0.0.1", extra: Record<string, string> = {}) => {
  const response = await POST(
    new Request("http://localhost:3100/api/account/sign-in", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3100",
        "x-forwarded-for": ip,
        ...extra,
      },
      body: JSON.stringify({ email }),
    }),
  );
  await Promise.all(later.splice(0));
  return response;
};

describe("sign-in is open to any address", () => {
  it("makes the account and sends one link to an address nobody has used", async () => {
    const store = customerStore(await database());
    expect(await store.find("new.person@example.test")).toBeUndefined();
    const response = await ask("New.Person@example.test", "10.0.1.1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sent: true });
    expect(await store.find("new.person@example.test")).toBeDefined();
    expect(testMailFor("new.person@example.test")?.text).toMatch(/\/account\/open\?token=/);
  });

  it("gives a second request the same account, not a second one, and the same answer", async () => {
    const store = customerStore(await database());
    const first = await ask("again@example.test", "10.0.2.1");
    const made = await store.find("again@example.test");
    const second = await ask("again@example.test", "10.0.2.2");
    expect(await second.json()).toEqual(await first.json());
    expect((await store.find("again@example.test"))!.id).toBe(made!.id);
  });

  it("still limits the requests for one address, in both directions", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 4; i += 1)
      codes.push((await ask("busy@example.test", `10.0.3.${i}`)).status);
    expect(codes).toEqual([200, 200, 200, 429]);
    // A different address is not held back by that one.
    expect((await ask("calm@example.test", "10.0.4.1")).status).toBe(200);
  });

  it("refuses what is not an address, and another site's page", async () => {
    expect((await ask("not an address", "10.0.5.1")).status).toBe(400);
    expect((await ask(42, "10.0.5.2")).status).toBe(400);
    expect(
      (await ask("x@example.test", "10.0.5.3", { "sec-fetch-site": "cross-site" })).status,
    ).toBe(403);
  });

  it("is closed when accounts are not open on the site", async () => {
    delete process.env.AAG_MAIL_TEST;
    try {
      expect((await ask("closed@example.test", "10.0.6.1")).status).toBe(404);
      const store = customerStore(await database());
      expect(await store.find("closed@example.test")).toBeUndefined();
    } finally {
      process.env.AAG_MAIL_TEST = "1";
    }
  });
});
