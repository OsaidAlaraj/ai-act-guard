import { customerStore, helpStore, openLocalDb } from "@aag/db";
import { describe, expect, it } from "vitest";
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
      ["ada@example.test", "New reply to your Keel help request"],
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
