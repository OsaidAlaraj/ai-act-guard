// Sends the sign-in email. Brevo (EU) when a key and a verified sender are set; a test mode keeps
// the mail in memory for the e2e run; otherwise accounts stay closed.
import { PRODUCT_NAME } from "../lib/brand";
import { siteUrl } from "./account-tokens";
import { mailHtml } from "./mail-html";

export interface Mail {
  to: string;
  subject: string;
  text: string;
  /** The button's words in the HTML version, for the first line that is only a link. */
  action?: string | undefined;
  /** Set when the mail is sent: the HTML made from `text`. */
  html?: string | undefined;
}

export type MailMode = "brevo" | "test" | "closed";

const loopback = (url: string) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(url);

/**
 * Brevo needs a key and a sender, and on the live site a real address for links and the header
 * that tells visitors apart. Test mode, which shows mails to anyone who asks, only ever runs
 * off Vercel and with links pointing at this machine.
 */
export function mailMode(env: Record<string, string | undefined> = process.env): MailMode {
  const live = env.NODE_ENV === "production";
  if (env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL) {
    const ready = !live || (env.AAG_TRUSTED_IP_HEADER && !loopback(siteUrl(env)));
    return ready ? "brevo" : "closed";
  }
  return env.AAG_MAIL_TEST === "1" && !env.VERCEL && loopback(siteUrl(env)) ? "test" : "closed";
}

const globals = globalThis as { aagTestMail?: Map<string, Mail> };

/** The last mail sent to an address in test mode. Nothing in any other mode. */
export function testMailFor(to: string, env: Record<string, string | undefined> = process.env) {
  return mailMode(env) === "test" ? globals.aagTestMail?.get(to.toLowerCase()) : undefined;
}

/** True when the mail was handed on. */
export async function sendMail(
  mail: Mail,
  env: Record<string, string | undefined> = process.env,
  send: typeof fetch = fetch,
): Promise<boolean> {
  const mode = mailMode(env);
  const html = mailHtml({
    subject: mail.subject,
    text: mail.text,
    action: mail.action,
    site: siteUrl(env),
  });
  if (mode === "test") {
    (globals.aagTestMail ??= new Map()).set(mail.to.toLowerCase(), { ...mail, html });
    return true;
  }
  if (mode !== "brevo") return false;
  try {
    const response = await send("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY!, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { email: env.BREVO_SENDER_EMAIL, name: `${PRODUCT_NAME}` },
        to: [{ email: mail.to }],
        subject: mail.subject,
        htmlContent: html,
        textContent: mail.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
