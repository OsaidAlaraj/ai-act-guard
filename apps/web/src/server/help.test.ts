import { customerStore, helpStore, openLocalDb } from "@aag/db";
import { describe, expect, it, vi } from "vitest";
import { createReplyLimiter, notifyCustomer } from "./help";

async function setup() {
  const db = await openLocalDb();
  const ada = (await customerStore(db).upsert("c1", "ada@example.test"))!;
  const store = helpStore(db);
  await store.open(ada.id, {
    id: "h1",
    reportId: "r1",
    company: "Northstar",
    tool: "Screener",
    documentType: "Write the AI notice",
    note: "",
    input: "{}",
  });
  return { store };
}
const now = new Date("2027-01-10T10:00:00Z");

describe("telling the customer about a reply", () => {
  it("sends one mail to the customer's own address, and not again within ten minutes", async () => {
    const { store } = await setup();
    const sent: { to: string; subject: string }[] = [];
    const send = async (mail: { to: string; subject: string }) => (sent.push(mail), true);
    expect(await notifyCustomer({ store, caseId: "h1", send, site: "https://k.test", now })).toBe(
      "sent",
    );
    expect(
      await notifyCustomer({
        store,
        caseId: "h1",
        send,
        site: "https://k.test",
        now: new Date(now.getTime() + 9 * 60_000),
      }),
    ).toBe("quiet");
    expect(sent.map((m) => [m.to, m.subject])).toEqual([
      ["ada@example.test", "New reply to your Brightline help request"],
    ]);
  });

  it("never fails the reply when the mail fails, and lets the next reply try again", async () => {
    const { store } = await setup();
    const throws = async () => {
      throw new Error("Brevo is down");
    };
    expect(
      await notifyCustomer({ store, caseId: "h1", send: throws, site: "https://k.test", now }),
    ).toBe("failed");
    const refuses = async () => false;
    expect(
      await notifyCustomer({ store, caseId: "h1", send: refuses, site: "https://k.test", now }),
    ).toBe("failed");
    const ok = async () => true;
    expect(
      await notifyCustomer({ store, caseId: "h1", send: ok, site: "https://k.test", now }),
    ).toBe("sent");
  });

  it("does nothing for a case that does not exist", async () => {
    const { store } = await setup();
    const send = async () => true;
    expect(await notifyCustomer({ store, caseId: "nope", send, site: "https://k.test", now })).toBe(
      "none",
    );
  });
});

describe("the reply-mail limit", () => {
  it("is six an hour for one address, and leaves another address alone", () => {
    const allow = createReplyLimiter();
    for (let i = 0; i < 6; i++) expect(allow("ada@example.test")).toBe(true);
    expect(allow("ada@example.test")).toBe(false);
    expect(allow("bob@example.test")).toBe(true);
  });
});

describe("the site-wide daily mail allowance", () => {
  it("is shared: a reply mail is not sent once sign-in mails have used it up, and the claim is given back", async () => {
    vi.stubEnv("AAG_MAIL_TEST", "1");
    vi.stubEnv("VERCEL", "");
    const { store } = await setup();
    // The neighbour first: with allowance left, the real path sends (test mode keeps the mail).
    expect(await notifyCustomer({ store, caseId: "h1", site: "https://k.test", now })).toBe("sent");
    const { mayMailToday } = await import("./account-guard");
    while (mayMailToday()) {
      // use the allowance up
    }
    const later = new Date(now.getTime() + 3_600_000);
    expect(await notifyCustomer({ store, caseId: "h1", site: "https://k.test", now: later })).toBe(
      "failed",
    );
    vi.unstubAllEnvs();
  });
});

describe("a failing database while telling the customer", () => {
  it("never throws: the reply is already saved", async () => {
    const { store } = await setup();
    const broken = {
      ...store,
      notifyAddress: async () => {
        throw new Error("connection lost");
      },
    };
    expect(
      await notifyCustomer({ store: broken as never, caseId: "h1", send: async () => true, now }),
    ).toBe("failed");
  });
});
