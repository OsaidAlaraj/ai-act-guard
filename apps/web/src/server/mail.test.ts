import { describe, expect, it, vi } from "vitest";
import { mailMode, sendMail, testMailFor } from "./mail";

const mail = { to: "Ada@Example.test", subject: "s", text: "t" };

describe("mail", () => {
  it("is closed without a key and a sender, and opens in test mode only when asked", () => {
    expect(mailMode({})).toBe("closed");
    expect(mailMode({ BREVO_API_KEY: "k" })).toBe("closed");
    expect(mailMode({ BREVO_API_KEY: "k", BREVO_SENDER_EMAIL: "a@b.test" })).toBe("brevo");
    expect(mailMode({ AAG_MAIL_TEST: "1" })).toBe("test");
  });

  it("never shows mail to visitors on Vercel or with a public link", () => {
    expect(mailMode({ AAG_MAIL_TEST: "1", VERCEL: "1" })).toBe("closed");
    expect(mailMode({ AAG_MAIL_TEST: "1", AAG_SITE_URL: "https://brightline-eu.vercel.app" })).toBe(
      "closed",
    );
    expect(mailMode({ AAG_MAIL_TEST: "1", AAG_SITE_URL: "http://localhost:3100" })).toBe("test");
  });

  it("stays closed on the live site without the visitor header or a real link address", () => {
    const live = {
      NODE_ENV: "production",
      BREVO_API_KEY: "k",
      BREVO_SENDER_EMAIL: "a@b.test",
      AAG_SITE_URL: "https://keel.example",
      AAG_TRUSTED_IP_HEADER: "x-real-ip",
    };
    expect(mailMode(live)).toBe("brevo");
    expect(mailMode({ ...live, AAG_TRUSTED_IP_HEADER: "" })).toBe("closed");
    expect(mailMode({ ...live, AAG_SITE_URL: "" })).toBe("closed");
  });

  it("keeps a test mail in memory and shows it only in test mode", async () => {
    const env = { AAG_MAIL_TEST: "1" };
    expect(await sendMail(mail, env)).toBe(true);
    expect(testMailFor("ada@example.test", env)?.subject).toBe("s");
    expect(testMailFor("ada@example.test", {})).toBeUndefined();
  });

  it("sends nothing when closed", async () => {
    const send = vi.fn();
    expect(await sendMail(mail, {}, send as unknown as typeof fetch)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("hands the mail to Brevo with the key in a header, and reports a refusal", async () => {
    const env = { BREVO_API_KEY: "key-123", BREVO_SENDER_EMAIL: "hello@keel.test" };
    const send = vi.fn(async () => new Response("{}", { status: 201 }));
    expect(await sendMail(mail, env, send as unknown as typeof fetch)).toBe(true);
    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect((init.headers as Record<string, string>)["api-key"]).toBe("key-123");
    expect(String(init.body)).not.toContain("key-123");
    const refused = vi.fn(async () => new Response("{}", { status: 401 }));
    expect(await sendMail(mail, env, refused as unknown as typeof fetch)).toBe(false);
    const down = vi.fn(async () => Promise.reject(new Error("down")));
    expect(await sendMail(mail, env, down as unknown as typeof fetch)).toBe(false);
  });
});
