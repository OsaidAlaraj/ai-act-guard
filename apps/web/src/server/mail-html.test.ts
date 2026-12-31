import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { linkMail } from "./account-tokens";
import { helpReplyMail } from "./help-request";
import { lawNoticeMail } from "./law-notices";
import { mailHtml, escapeHtml } from "./mail-html";
import { sendMail, testMailFor } from "./mail";

const SITE = "http://localhost:3100";
const LINK = `${SITE}/account/open?token=abc%2Bdef`;
const env = { AAG_MAIL_TEST: "1", AAG_SITE_URL: SITE };
const html = (mail: { subject: string; text: string; action?: string }) =>
  mailHtml({ ...mail, site: SITE });

describe("the HTML mail", () => {
  it("carries the same link as the text, as the button and as plain text below it", () => {
    const mail = linkMail("ada@example.test", LINK);
    const page = html(mail);
    const link = /https?:\/\/\S+/.exec(mail.text)![0];
    expect(link).toBe(LINK);
    expect(page.split(`href="${LINK}"`).length - 1).toBe(2);
    expect(page).toContain(">Open my account<");
    expect(page).toContain("It works once and stops working after 30 minutes.");
  });

  it("escapes what it is given: a hostile address or link never becomes markup", () => {
    const hostile = `"><img src=x onerror=alert(1)>`;
    const page = html({
      subject: `Hello ${hostile}`,
      text: `Sent to ${hostile}\n\nhttps://example.test/?a="><script>x</script>\n\nIndicative assessment, not legal advice.`,
    });
    expect(page).not.toContain("<img");
    expect(page).not.toContain("<script");
    expect(page).toContain(escapeHtml(hostile));
    expect(escapeHtml(`<&>"'`)).toBe("&lt;&amp;&gt;&quot;&#39;");
  });

  it("is plain table and inline style: no remote picture, no script, a 600px column", () => {
    const page = html(linkMail("a@example.test", LINK));
    expect(page).not.toMatch(/<img|<script|<link |url\(|@import/i);
    expect(page).toContain("max-width:600px");
    expect(page).toContain('name="color-scheme"');
    expect(page).toContain("Privacy policy");
  });

  it("is made for every mail the site sends, from the same text", async () => {
    for (const mail of [
      linkMail("a@example.test", LINK),
      helpReplyMail("a@example.test", SITE),
      lawNoticeMail("a@example.test", 2, SITE, "tok"),
    ]) {
      const sent = await sendMail({ ...mail }, env);
      expect(sent).toBe(true);
      const stored = testMailFor(mail.to, env)!;
      expect(stored.html).toContain("<table");
      for (const url of mail.text.match(/https?:\/\/\S+/g) ?? [])
        expect(stored.html, url).toContain(escapeHtml(url));
      expect(findBannedWording(stored.html!.replace(/<[^>]*>/g, " "))).toEqual([]);
    }
  });
});
