// The expert area (D9): invite-only sign-in and the case database. Without a secret, an invite
// code and at least one invited address it stays closed.
import { openLocalDb, schema } from "@aag/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { headers } from "next/headers";

const globals = globalThis as { aagDb?: ReturnType<typeof openLocalDb> };

/** One database per process; PGlite must not open the same folder twice. */
export const database = () => (globals.aagDb ??= openLocalDb(process.env.AAG_DB_DIR || ".data/db"));

export function expertSettings(env: Record<string, string | undefined> = process.env) {
  const secret = env.BETTER_AUTH_SECRET ?? "";
  const invite = env.AAG_EXPERT_INVITE_CODE ?? "";
  const emails = (env.AAG_EXPERT_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (secret.length < 32 || invite.length < 12 || emails.length === 0) return undefined;
  return { secret, invite, emails };
}

async function build(settings: NonNullable<ReturnType<typeof expertSettings>>) {
  return betterAuth({
    secret: settings.secret,
    database: drizzleAdapter(await database(), { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    rateLimit: { enabled: true },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        const email = String(ctx.body?.email ?? "").toLowerCase();
        const code = ctx.headers?.get("x-invite-code");
        if (code !== settings.invite || !settings.emails.includes(email)) {
          throw new APIError("FORBIDDEN", { message: "This address is not invited." });
        }
      }),
    },
  });
}

let auth: ReturnType<typeof build> | undefined;

export function expertAuth() {
  const settings = expertSettings();
  return settings ? (auth ??= build(settings)) : undefined;
}

/** The signed-in expert, or nothing. Every expert page and action asks this first. */
export async function currentExpert(): Promise<{ email: string } | undefined> {
  // Read the request first: it marks the page as per-request, so a build without the expert
  // settings cannot bake "signed out" into a static page.
  const request = await headers();
  const instance = await expertAuth();
  const found = await instance?.api.getSession({ headers: request });
  // Removing an address from the list ends that person's access at once.
  const email = found?.user.email.toLowerCase();
  return email && expertSettings()?.emails.includes(email) ? { email } : undefined;
}
