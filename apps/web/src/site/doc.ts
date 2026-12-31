// A page's saved content, checked against what the page is shaped like. The admin can change any
// word, but not the shape, so a saved page can never break the page that shows it.
import { findBannedWording } from "@aag/engine";
import { normalSize } from "./text-size";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export const MAX_TEXT = 4_000;
export const MAX_ITEMS = 40;
export const MAX_DOC_BYTES = 150_000;

const IMAGE = /^\/media\/[0-9a-f]{16}$/;
const HREF = /^(\/(?!\/)|#|https:\/\/|mailto:)/;

export const isImageKey = (key: string) => /(image|logo)$/i.test(key);

/** The ids of the pictures a document points at. */
export function imagesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => imagesIn(v, found));
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      if (isImageKey(key) && typeof v === "string" && IMAGE.test(v)) found.push(v.slice(7));
      else imagesIn(v, found);
    }
  }
  return found;
}

function conform(shape: unknown, value: unknown, path: string, key = ""): unknown {
  const fail = (why: string): never => {
    throw new DocError(`${path || "page"}: ${why}`);
  };
  if (typeof shape === "string") {
    if (typeof value !== "string") return fail("must be text");
    if (value.length > MAX_TEXT) return fail("is too long");
    if (isImageKey(key) && value !== "" && !IMAGE.test(value))
      return fail("is not an uploaded picture");
    if (key === "href" && !HREF.test(value)) {
      return fail("a link must start with /, #, https:// or mailto:");
    }
    const banned = findBannedWording(value);
    if (banned.length > 0)
      return fail(`uses wording this product never uses (${banned.join(", ")})`);
    return value.trim() === value ? value : value.trim();
  }
  if (typeof shape === "boolean")
    return typeof value === "boolean" ? value : fail("must be on or off");
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) return fail("must be a list");
    if (value.length > MAX_ITEMS) return fail("has too many items");
    return value.map((item, i) => conform(shape[0], item, `${path}[${i + 1}]`, key));
  }
  if (shape && typeof shape === "object" && key === "sizes") {
    // The three sizes are names, never free values: anything else is Normal. A page saved before
    // sizes existed has none, which is all Normal.
    const given = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
    return Object.fromEntries(Object.keys(shape).map((k) => [k, normalSize(given[k])]));
  }
  if (shape && typeof shape === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail("is missing");
    const given = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(shape).map(([k, s]) => [
        k,
        conform(s, given[k], path ? `${path} › ${k}` : k, k),
      ]),
    );
  }
  return fail("is not allowed");
}

export class DocError extends Error {}

/** The document with its text tidied, or the first thing that is wrong with it. */
export function checkDoc<T>(
  defaults: T,
  doc: unknown,
): { doc: T; problem?: undefined } | { doc?: undefined; problem: string } {
  try {
    if (JSON.stringify(doc).length > MAX_DOC_BYTES) return { problem: "The page is too large." };
    return { doc: conform(defaults, doc, "") as T };
  } catch (error) {
    if (error instanceof DocError) return { problem: error.message };
    throw error;
  }
}

/**
 * What a visitor sees: the saved page laid over the shipped one. Anything saved that no longer
 * fits (a field that was renamed) falls back to the shipped value for that field.
 */
export function overlay<T>(defaults: T, saved: unknown): T {
  if (Array.isArray(defaults)) {
    if (!Array.isArray(saved)) return defaults;
    return saved.map((item) => overlay(defaults[0], item)) as T;
  }
  if (defaults && typeof defaults === "object") {
    const given = saved && typeof saved === "object" ? (saved as Record<string, unknown>) : {};
    return Object.fromEntries(
      Object.entries(defaults).map(([k, d]) => [k, overlay(d, given[k])]),
    ) as T;
  }
  return typeof saved === typeof defaults ? (saved as T) : defaults;
}

export type { Json };
