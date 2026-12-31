// Tokens for sign-in links and sessions. Only hashes are stored.
import { PRODUCT_NAME } from "../lib/brand";
import { createHash, randomBytes } from "node:crypto";
import { LINK_MINUTES, SESSION_DAYS } from "../lib/account-constants";

export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export { LINK_MINUTES, SESSION_DAYS };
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
  action: "Open my account",
  subject: `Your ${PRODUCT_NAME} sign-in link`,
  text: [
    `Open this link to see your saved ${PRODUCT_NAME} reports:`,
    "",
    link,
    "",
    `It works once and stops working after ${LINK_MINUTES} minutes.`,
    "If you did not ask for it, you can ignore this email.",
    "",
    `${PRODUCT_NAME} gives an indicative assessment, not legal advice.`,
  ].join("\n"),
});
