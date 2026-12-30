import { describe, expect, it } from "vitest";
import { emailOf, hashToken, linkFor, linkMail, newToken, siteUrl } from "./account-tokens";

describe("tokens", () => {
  it("makes a different long token each time and stores only its hash", () => {
    const [a, b] = [newToken(), newToken()];
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(hashToken(a)).not.toContain(a);
    expect(hashToken(a)).toBe(hashToken(a));
  });
});

describe("emailOf", () => {
  it("accepts an address and tidies it", () => {
    expect(emailOf("  Ada@Example.TEST ")).toBe("ada@example.test");
  });
  it("refuses what is not one", () => {
    for (const bad of [
      "",
      "ada",
      "ada@",
      "a b@x.test",
      5,
      undefined,
      `${"a".repeat(201)}@x.test`,
    ]) {
      expect(emailOf(bad)).toBeUndefined();
    }
  });
});

describe("the link", () => {
  it("points where the site owner says, never at a request's host", () => {
    expect(siteUrl({ AAG_SITE_URL: "https://keel.example/" })).toBe("https://keel.example");
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "brightline-eu.vercel.app" })).toBe(
      "https://brightline-eu.vercel.app",
    );
    expect(linkFor("a b", { AAG_SITE_URL: "https://k.test" })).toBe(
      "https://k.test/account/open?token=a%20b",
    );
  });
  it("says nothing the product may not say", () => {
    const { text, subject } = linkMail("a@x.test", "https://k.test/l");
    expect(`${subject} ${text}`).not.toMatch(/compliant|certified|approved|guaranteed|\bCE\b/i);
    expect(text).toContain("not legal advice");
  });
});
