// The expert area (D9): invite-only sign-in and the case database. Without a secret, an invite
// code and at least one invited address it stays closed.
import { openDb, schema, staffStore, type Role } from "@aag/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { headers } from "next/headers";
import { callerKey, createLimiter, signInKey } from "./limit";

const globals = globalThis as { aagDb?: ReturnType<typeof openDb> };

/** One database per process; PGlite must not open the same folder twice. */
export const database = () =>
  (globals.aagDb ??= openDb({
    url: process.env.DATABASE_URL,
    folder: process.env.AAG_DB_DIR || ".data/db",
  }));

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

/** Sign-in attempts per email and caller, and sign-ups per caller, each quarter hour. */
const attempts = createLimiter(10, 900_000);
/** All sign-ups together, so more source addresses do not buy more guesses at the invite code. */
const signUps = createLimiter(30, 900_000);

async function build(settings: NonNullable<ReturnType<typeof expertSettings>>) {
  const db = await database();
  return betterAuth({
    secret: settings.secret,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: { enabled: true, minPasswordLength: 12 },
    rateLimit: { enabled: true },
    // Only a header the host's proxy overwrites is believed (see server/limit).
    advanced: {
      ipAddress: { ipAddressHeaders: [process.env.AAG_TRUSTED_IP_HEADER || "x-aag-no-proxy"] },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const signUp = ctx.path === "/sign-up/email";
        if (!signUp && ctx.path !== "/sign-in/email") return;
        const email = String(ctx.body?.email ?? "").toLowerCase();
        // Sign-ups are counted by caller, so the invite code cannot be guessed by changing address.
        const key = signUp ? `sign-up:${callerKey(ctx.request!)}` : signInKey(email, ctx.request!);
        if (!attempts(key) || (signUp && !signUps("all"))) {
          throw new APIError("TOO_MANY_REQUESTS", { message: "Too many attempts. Try later." });
        }
        if (!signUp) return;
        const code = ctx.headers?.get("x-invite-code") ?? "";
        // The site's own admins use the code set where it is hosted; everyone else uses the
        // one-time code an admin issued for their address.
        const invited =
          (code === settings.invite && settings.emails.includes(email)) ||
          (await staffStore(db).accepts(email, code));
        if (!invited) throw new APIError("FORBIDDEN", { message: "This address is not invited." });
      }),
    },
  });
}

let auth: ReturnType<typeof build> | undefined;

export function expertAuth() {
  const settings = expertSettings();
  return settings ? (auth ??= build(settings)) : undefined;
}

/** What this address may do: admins set where the site is hosted, then people an admin added. */
export async function roleOf(email: string): Promise<Role | undefined> {
  const address = email.toLowerCase();
  if (expertSettings()?.emails.includes(address)) return "admin";
  return (await staffStore(await database()).get(address))?.role as Role | undefined;
}

/** The signed-in expert, or nothing. Every expert page and action asks this first. */
export async function currentExpert(): Promise<{ email: string; role: Role } | undefined> {
  // Read the request first: it marks the page as per-request, so a build without the expert
  // settings cannot bake "signed out" into a static page.
  const request = await headers();
  const instance = await expertAuth();
  const found = await instance?.api.getSession({ headers: request });
  // Removing a person ends their access at once.
  const email = found?.user.email.toLowerCase();
  const role = email ? await roleOf(email) : undefined;
  return email && role ? { email, role } : undefined;
}

/** The signed-in admin, or nothing. The website, messages and people pages ask this. */
export async function currentAdmin() {
  const expert = await currentExpert();
  return expert?.role === "admin" ? expert : undefined;
}
