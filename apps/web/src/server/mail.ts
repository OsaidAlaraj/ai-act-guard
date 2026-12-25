// Sends the sign-in email. Brevo (EU) when a key and a verified sender are set; a test mode keeps
// the mail in memory for the e2e run; otherwise accounts stay closed.

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export type MailMode = "brevo" | "test" | "closed";

export function mailMode(env: Record<string, string | undefined> = process.env): MailMode {
  if (env.BREVO_API_KEY && env.BREVO_SENDER_EMAIL) return "brevo";
  return env.AAG_MAIL_TEST === "1" ? "test" : "closed";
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
  if (mode === "test") {
    (globals.aagTestMail ??= new Map()).set(mail.to.toLowerCase(), mail);
    return true;
  }
  if (mode !== "brevo") return false;
  try {
    const response = await send("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env.BREVO_API_KEY!, "content-type": "application/json" },
      body: JSON.stringify({
        sender: { email: env.BREVO_SENDER_EMAIL, name: "Keel" },
        to: [{ email: mail.to }],
        subject: mail.subject,
        textContent: mail.text,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
