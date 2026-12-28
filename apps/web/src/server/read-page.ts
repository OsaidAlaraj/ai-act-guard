// One reading of a product page or description: fetch, ask the model, filter. No state beyond
// the call budget; nothing typed or fetched is stored.
import {
  maskBannedWording,
  pickPages,
  readFacts,
  type Hint,
  type ModelPort,
  type ModelRequest,
} from "@aag/engine";
import type { FetchFailure, FetchedPage } from "./fetch-page";
import { readDocument, type DocumentFailure } from "./read-document";
import { rankLinks, SHOWCASE } from "./read-extract";

/** Pages of the same website read after the one the person gave. */
export const EXTRA_PAGES = 3;
/** The whole of the extra reading must end in this time, whatever the pages do. */
const EXTRA_PAGES_MS = 20_000;
/** What one page may add to the text the model reads; the first page gets more. */
const FIRST_PAGE_CHARS = 12_000;
const EXTRA_PAGE_CHARS = 4_000;
/** Less page text than this says nothing about a product. */
const LEAST_TEXT = 200;

/** What to tell the person, in plain words, for each real reason a page was not read. */
const PROBLEMS: Readonly<Record<FetchFailure, string>> = {
  "bad-address": "That is not a web address we can read. It should look like https://example.com.",
  blocked: "That address is not one we are allowed to visit.",
  "too-large": "That page is too large or too tangled for us to read safely.",
  "not-html": "That address is not a web page we can read (it may be a file or an app).",
  "not-allowed":
    "That website’s robots.txt asks automated readers to stay away, so we did not read it.",
  refused:
    "That website turned our reader away (it answered that access is not allowed, or that there were too many requests). Many sites do this to automated visitors.",
  "not-found": "That address did not lead to a page: the website said it was not found.",
  "server-error": "That website had an error of its own when we asked for the page.",
  timeout: "That website took too long to answer.",
  unreachable: "We could not connect to that address.",
  "login-wall": "That link leads to a sign-in page, so there is nothing about the product to read.",
  "too-little-text":
    "That page has almost no text we can read. It may be built with scripts that only run in a browser.",
};
const WHAT_NEXT = " Describe the tool in your own words instead, or paste a link to another page.";

/** The sentence for a failure; a robots.txt line number is shown, nothing else the site sent. */
export function problemMessage(reason: FetchFailure, detail?: string): string {
  const line =
    reason === "not-allowed" && detail && /^line \d{1,6}$/.test(detail) ? ` (${detail})` : "";
  const base = PROBLEMS[reason];
  return `${line ? base.replace("stay away", `stay away${line}`) : base}${WHAT_NEXT}`;
}

export type ReadResult =
  | {
      readonly status: "ok";
      readonly hints: readonly Hint[];
      readonly disagreed: readonly string[];
      readonly steered?: true | undefined;
      readonly model: string;
      /** The pages of the website that were read (paths only). */
      readonly pages?: readonly string[];
      /** Only the first part of a very large page was read. */
      readonly truncated?: true;
    }
  | {
      readonly status: "unreadable";
      readonly reason: FetchFailure;
      /** The real reason in plain words, safe to show as text. */
      readonly message: string;
    }
  | { readonly status: "bad-file"; readonly reason: DocumentFailure }
  | { readonly status: "unavailable" | "capped" | "busy" | "failed" | "timeout" };

export interface ReadInput {
  readonly url?: string | undefined;
  /** The name the person gave the tool. */
  readonly tool?: string | undefined;
  readonly description?: string | undefined;
  /** A PDF or Word file, as base64. */
  readonly file?: string | undefined;
}

/** What really happened, in order. Paths only: nothing a page wrote is passed on but its path. */
export type Progress =
  | { readonly step: "opened"; readonly path: string }
  | { readonly step: "chose"; readonly paths: readonly string[] }
  | { readonly step: "read"; readonly path: string }
  | { readonly step: "checking" };

export interface ReadDeps {
  readonly model?: ModelPort | undefined;
  readonly fetch: (url: string) => Promise<FetchedPage>;
  readonly signal?: AbortSignal;
  /** Told as each step is done, so the person can watch the reading happen. */
  readonly onProgress?: (progress: Progress) => void;
}

class CallCapError extends Error {}

const DEFAULT_CALL_CAP = 60;

/** A setting that is not a whole number allows no calls, never unlimited ones. */
export function callCap(setting: string | undefined): number {
  if (setting === undefined) return DEFAULT_CALL_CAP;
  return /^\d+$/.test(setting) && Number.isSafeInteger(Number(setting)) ? Number(setting) : 0;
}

/** Reads a request body, stopping as soon as it passes the limit. */
export async function readLimited(request: Request, limit: number): Promise<string | undefined> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > limit) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Refuses model calls past the cap, counted per day (UTC) while the server runs. */
export function createCallBudget(
  model: ModelPort,
  cap: number,
  now: () => number = Date.now,
): ModelPort {
  let used = 0;
  let day = 0;
  return {
    async complete(request: ModelRequest) {
      const today = Math.floor(now() / 86_400_000);
      if (today !== day) {
        day = today;
        used = 0;
      }
      if (used >= cap) throw new CallCapError(`Model call cap of ${cap} reached`);
      used += 1;
      return model.complete(request);
    },
  };
}

/** Only the path of a page-written address is passed on, and only plain characters of it. */
const pathOf = (address: string) => {
  try {
    return new URL(address).pathname.replace(/[^\w\-./~%]/g, "").slice(0, 80) || "/";
  } catch {
    return "/";
  }
};

/** "example.com" is meant as "https://example.com"; anything with another scheme is left alone. */
const withScheme = (address: string) =>
  /^[a-z][a-z0-9+.-]*:/i.test(address) && !/^[^/]+:\d+(\/|$)/.test(address)
    ? address
    : `https://${address.replace(/^\/\//, "")}`;

interface Gathered {
  readonly text: string;
  readonly lang: string;
  readonly pages: readonly string[];
}

/** How many ranked links the model is shown when it chooses the extra pages. */
const CHOOSE_FROM = 24;

/** The extra pages to read: the model's choice from the ranked list, else the first few by rank. */
async function pagesToRead(
  base: URL,
  page: Extract<FetchedPage, { ok: true }>,
  deps: ReadDeps,
  productName: string | undefined,
): Promise<URL[]> {
  const all = rankLinks(base, page.links ?? [], page.lang);
  // Pages that show the product, not explain it, are not offered while there are enough others.
  const explaining = all.filter((e) => !SHOWCASE.test(`${e.url.pathname} ${e.text}`));
  const ranked = (explaining.length > EXTRA_PAGES ? explaining : all).slice(0, CHOOSE_FROM);
  const byRank = ranked.slice(0, EXTRA_PAGES).map((entry) => entry.url);
  if (!deps.model || ranked.length <= EXTRA_PAGES) return byRank;
  try {
    const chosen = await pickPages(
      deps.model,
      ranked.map(({ url, text }, id) => ({
        id,
        path: pathOf(url.href),
        text: text.replace(/\s+/g, " ").slice(0, 80),
      })),
      EXTRA_PAGES,
      { productName, signal: deps.signal },
    );
    return chosen.length ? chosen.map((id) => ranked[id]!.url) : byRank;
  } catch {
    // A choice that failed, or ran into the call cap, never stops the reading: rank decides.
    return byRank;
  }
}

/** The page, then a few more of the same website that say what the product is. */
async function gather(
  page: Extract<FetchedPage, { ok: true }>,
  deps: ReadDeps,
  productName?: string,
): Promise<Gathered> {
  const sections = [page.text.slice(0, FIRST_PAGE_CHARS)];
  const pages = [pathOf(page.finalUrl ?? "")];
  deps.onProgress?.({ step: "opened", path: pages[0]! });
  const base = URL.canParse(page.finalUrl ?? "") ? new URL(page.finalUrl!) : undefined;
  if (base && page.links?.length) {
    const wanted = await pagesToRead(base, page, deps, productName);
    deps.onProgress?.({ step: "chose", paths: wanted.map((url) => pathOf(url.href)) });
    const deadline = new Promise<undefined>((done) => setTimeout(done, EXTRA_PAGES_MS, undefined));
    // Each page is announced when it arrives, not when the slowest one does.
    const fetched = await Promise.all(
      wanted.map(async (url) => {
        const got = await Promise.race([deps.fetch(url.href).catch(() => undefined), deadline]);
        if (got?.ok) deps.onProgress?.({ step: "read", path: pathOf(url.href) });
        return got;
      }),
    );
    for (const extra of fetched) {
      if (!extra?.ok || !extra.finalUrl) continue;
      // A link that led off the website, or back to a page already read, adds nothing.
      const landed = pathOf(extra.finalUrl);
      const same =
        new URL(extra.finalUrl).hostname.replace(/^www\./, "") ===
        base.hostname.replace(/^www\./, "");
      if (!same || pages.includes(landed)) continue;
      pages.push(landed);
      sections.push(
        `Another page of the same website (${landed}):\n${extra.text.slice(0, EXTRA_PAGE_CHARS)}`,
      );
    }
  }
  return { text: sections.join("\n\n"), lang: page.lang ?? "", pages };
}

export async function readPage(input: ReadInput, deps: ReadDeps): Promise<ReadResult> {
  if (!deps.model) return { status: "unavailable" };
  let text = input.description ?? "";
  let lang = "";
  let pages: readonly string[] | undefined;
  let pageText = "";
  let truncated = false;
  if (input.file) {
    const document = await readDocument(
      Buffer.from(input.file, "base64"),
      deps.signal as AbortSignal | undefined,
    );
    if (!document.ok) return { status: "bad-file", reason: document.reason };
    text = [text, document.text].filter(Boolean).join("\n");
  }
  if (input.url) {
    const page = await deps.fetch(withScheme(input.url));
    if (!page.ok) {
      return {
        status: "unreadable",
        reason: page.reason,
        message: problemMessage(page.reason, page.detail),
      };
    }
    const site = await gather(page, deps, input.tool);
    // Words about the page itself do not count as reading it.
    if (!text.trim() && site.text.replace(/\s+/g, " ").trim().length < LEAST_TEXT) {
      return {
        status: "unreadable",
        reason: "too-little-text",
        message: problemMessage("too-little-text"),
      };
    }
    lang = site.lang;
    pages = site.pages;
    pageText = site.text;
    truncated = page.truncated === true;
  }
  deps.onProgress?.({ step: "checking" });
  try {
    const read = await readFacts(deps.model, pageText, {
      lang,
      signal: deps.signal,
      productName: input.tool,
      userWords: text,
    });
    // The sentence stays as evidence; wording we never print is masked in it.
    const hints = read.hints.map((hint) => ({
      ...hint,
      quote: maskBannedWording(hint.quote.replace(/\s+/g, " ")),
    }));
    return {
      status: "ok",
      hints,
      disagreed: read.disagreed,
      steered: read.steered,
      model: read.model,
      ...(pages ? { pages } : {}),
      ...(truncated ? { truncated: true as const } : {}),
    };
  } catch (error) {
    const ran = deps.signal as AbortSignal | undefined;
    const status =
      error instanceof CallCapError
        ? "capped"
        : ran?.reason?.name === "TimeoutError"
          ? "timeout"
          : "failed";
    // The status and the error's name only: a message can carry page text.
    console.error(`Page reading ${status}:`, (error as Error).constructor.name);
    return { status };
  }
}
