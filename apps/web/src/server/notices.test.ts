import { noticeStore, openLocalDb } from "@aag/db";
import { describe, expect, it, vi } from "vitest";
import type { Mail } from "./mail";
import { notifyOwnerOfMessage } from "./notices";

const env = {
  AAG_NOTICE_EMAIL: "owner@example.test",
  AAG_MAIL_TEST: "1",
  AAG_SITE_URL: "http://localhost:3000",
};
const at = (time: string) => new Date(`2026-12-26T${time}Z`);

async function setup() {
  const db = await openLocalDb();
  const sent: Mail[] = [];
  const send = vi.fn(async (mail: Mail) => (sent.push(mail), true));
  return { db, sent, send };
}

describe("the owner's notice of a contact message", () => {
  it("sends one mail an hour, however many messages arrive", async () => {
    const { db, sent, send } = await setup();
    const tell = (time: string) => notifyOwnerOfMessage({ db, env, send, now: at(time) });
    expect(await tell("10:00:00")).toBe("sent");
    for (let i = 0; i < 20; i++) expect(await tell("10:59:59")).toBe("quiet");
    expect(await tell("11:00:00")).toBe("sent");
    expect(sent).toHaveLength(2);
    expect(sent[0]).toEqual({
      to: "owner@example.test",
      subject: "New message on Brightline",
      text: [
        "A new message arrived through the contact form. Read it in the console:",
        "",
        "http://localhost:3000/expert/messages",
        "",
        "At most one of these emails is sent an hour, so more messages may be waiting.",
      ].join("\n"),
    });
  });

  it("does nothing without a valid address or a way to send", async () => {
    const { db, send } = await setup();
    for (const broken of [
      { ...env, AAG_NOTICE_EMAIL: "" },
      { ...env, AAG_NOTICE_EMAIL: "not an address" },
      { ...env, AAG_MAIL_TEST: "" },
    ]) {
      expect(await notifyOwnerOfMessage({ db, env: broken, send })).toBe("off");
    }
    expect(send).not.toHaveBeenCalled();
    expect(await noticeStore(db).countSince("contact", new Date(0))).toBe(0);
  });

  it("tries again after a failed send, and never throws", async () => {
    const { db } = await setup();
    const now = at("10:00:00");
    const fail = async () => false;
    const boom = async (): Promise<boolean> => {
      throw new Error("down");
    };
    expect(await notifyOwnerOfMessage({ db, env, send: fail, now })).toBe("failed");
    expect(await notifyOwnerOfMessage({ db, env, send: boom, now })).toBe("failed");
    expect(await notifyOwnerOfMessage({ db, env, send: async () => true, now })).toBe("sent");
    await expect(notifyOwnerOfMessage({ db: {} as never, env, now })).resolves.toBe("failed");
  });
});
