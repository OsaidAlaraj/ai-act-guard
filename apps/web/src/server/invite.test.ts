import { openLocalDb, staffStore } from "@aag/db";
import { describe, expect, it, vi } from "vitest";
import { sendInvite } from "./invite";
import type { Mail } from "./mail";

const db = await openLocalDb();

describe("inviting a person to the expert area", () => {
  it("mails the code and the sign-in link once, stores the role, and shows no code on screen", async () => {
    const send = vi.fn(async (_mail: Mail) => true);
    const result = await sendInvite(
      db,
      "boss@example.test",
      "new.expert@example.test",
      "expert",
      send,
    );
    expect(result).toEqual({ sent: true, email: "new.expert@example.test", role: "expert" });
    expect(send).toHaveBeenCalledTimes(1);
    const mail = send.mock.calls[0]![0];
    const code = /one-time code:\n\n(\S+)/.exec(mail.text)![1]!;
    expect(mail.to).toBe("new.expert@example.test");
    expect(mail.text).toContain("/expert/sign-in");
    expect(await staffStore(db).accepts("new.expert@example.test", code)).toBe(true);
    expect((await staffStore(db).get("new.expert@example.test"))?.role).toBe("expert");
  });

  it("falls back to showing the code when the mail cannot be sent, so nobody is locked out", async () => {
    for (const send of [async () => false, async () => Promise.reject(new Error("down"))]) {
      const email = `fallback${Math.random().toString(36).slice(2, 7)}@example.test`;
      const result = await sendInvite(db, "boss@example.test", email, "admin", send);
      expect(result.sent).toBeUndefined();
      expect(result.code).toBeTruthy();
      expect(await staffStore(db).accepts(email, result.code!)).toBe(true);
    }
  });

  it("limits invitations for one address, and not for another", async () => {
    const send = async () => true;
    const results = [];
    for (let i = 0; i < 4; i += 1) {
      results.push(await sendInvite(db, "boss@example.test", "busy@example.test", "expert", send));
    }
    expect(results.map((r) => !!r.problem)).toEqual([false, false, false, true]);
    expect(
      (await sendInvite(db, "boss@example.test", "calm@example.test", "expert", send)).sent,
    ).toBe(true);
  });
});
