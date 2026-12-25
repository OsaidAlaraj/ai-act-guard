// Tokens for sign-in links and sessions. Only hashes are stored.
import { createHash, randomBytes } from "node:crypto";

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const LINK_MINUTES = 30;
export const SESSION_DAYS = 30;
export const COOKIE = "keel_account";

export const EMAIL = /^[^\s@]{1,100}@[^\s@]{1,100}\.[^\s@]{2,}$/;

/** The address typed, tidied; undefined when it is not one. */
export function emailOf(value: unknown): string | undefined {
  const text = typeof value === "string" ? value.trim().toLowerCase() : "";
  return text.length <= 200 && EMAIL.test(text) ? text : undefined;
}

/** Where links point: set by the site owner, never taken from the request's Host header. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  if (env.AAG_SITE_URL) return env.AAG_SITE_URL.replace(/\/$/, "");
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const linkFor = (token: string, env?: Record<string, string | undefined>) =>
  `${siteUrl(env)}/account/open?token=${encodeURIComponent(token)}`;

export const linkMail = (to: string, link: string) => ({
  to,
  subject: "Your Keel sign-in link",
  text: [
    "Open this link to see your saved Keel reports:",
    "",
    link,
    "",
    `It works once and stops working after ${LINK_MINUTES} minutes.`,
    "If you did not ask for it, you can ignore this email.",
    "",
    "Keel gives an indicative assessment, not legal advice.",
  ].join("\n"),
});
