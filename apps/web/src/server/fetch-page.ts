// Reads one public page a stranger typed in. The address and the page are both untrusted:
// http(s) only, no private addresses (checked on every hop), size and time limits, HTML only.
import { PRODUCT_NAME } from "../lib/brand";
import { Agent as HttpAgent, get as httpGet, type IncomingMessage } from "node:http";
import { get as httpsGet } from "node:https";
import { Readable } from "node:stream";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import { RequestFilteringHttpAgent, RequestFilteringHttpsAgent } from "request-filtering-agent";
import robotsParser from "robots-parser";
import { extractPage, type PageLink } from "./read-extract";

export const MAX_PAGE_BYTES = 1_000_000;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
/** Parsing is synchronous and its cost grows with nesting, so deeply nested pages are refused. */
const MAX_DEPTH = 500;
const USER_AGENT = `${PRODUCT_NAME}/0.1 (reads up to four pages on request)`;

/**
 * Why a page was not read. "not-allowed" is robots.txt, "refused" is the site turning visitors
 * like us away (401, 403, 429), and "blocked" is this app's own guard against private addresses.
 */
export type FetchFailure =
  | "bad-address"
  | "blocked"
  | "too-large"
  | "not-html"
  | "not-allowed"
  | "refused"
  | "not-found"
  | "server-error"
  | "timeout"
  | "unreachable"
  | "login-wall"
  | "too-little-text";

export type FetchedPage =
  | {
      readonly ok: true;
      readonly title: string;
      readonly text: string;
      /** The page's own language code, or "". */
      readonly lang?: string;
      /** Where the page ended up after redirects. */
      readonly finalUrl?: string;
      readonly links?: readonly PageLink[];
      /** Only the first part of a page over the size limit was read. */
      readonly truncated?: boolean;
    }
  | {
      readonly ok: false;
      readonly reason: FetchFailure;
      /** The robots.txt line that said no, or the HTTP status, for the message. */
      readonly detail?: string;
    };

export interface FetchOptions {
  /** Ends the read when the caller has given up. */
  readonly signal?: AbortSignal | undefined;
  /** One exact origin the private-address guard lets through: the local test page. */
  readonly testOrigin?: string | undefined;
  readonly timeoutMs?: number;
}

class PageError extends Error {
  constructor(
    readonly reason: FetchFailure,
    readonly detail?: string,
  ) {
    super(reason);
  }
}

/** A read that ran out of time says so; any other abort is the caller giving up. */
const stopped = (signal: AbortSignal): FetchFailure =>
  (signal.reason as Error | undefined)?.name === "TimeoutError" ? "timeout" : "unreachable";

/** What a reply other than 200 means for a reader that is not signed in. */
function failureForStatus(status: number): FetchFailure {
  if (status === 401 || status === 403 || status === 429 || status === 451) return "refused";
  if (status === 404 || status === 410) return "not-found";
  return status >= 500 ? "server-error" : "unreachable";
}

function parseAddress(address: string, options: FetchOptions, base?: URL): URL {
  let url: URL;
  try {
    url = new URL(address, base);
  } catch {
    throw new PageError("bad-address");
  }
  const web = url.protocol === "http:" || url.protocol === "https:";
  const usualPort = url.port === "" || url.origin === options.testOrigin;
  if (!web || !usualPort || url.username || url.password) throw new PageError("bad-address");
  return url;
}

/** One request through the guard. `fetch` must not be used: it would skip the agent. */
function request(url: URL, options: FetchOptions, signal: AbortSignal): Promise<IncomingMessage> {
  const secure = url.protocol === "https:";
  const agent =
    url.origin === options.testOrigin && !secure
      ? new HttpAgent()
      : secure
        ? new RequestFilteringHttpsAgent()
        : new RequestFilteringHttpAgent();
  return new Promise((resolve, reject) => {
    const fail = (error: Error) =>
      reject(
        new PageError(
          /not allowed/i.test(error.message)
            ? "blocked"
            : signal.aborted
              ? stopped(signal)
              : "unreachable",
        ),
      );
    try {
      const send = secure ? httpsGet : httpGet;
      const headers = { "user-agent": USER_AGENT, accept: "text/html,text/plain" };
      const sent = send(url, { agent, signal, headers }, resolve).on("error", fail);
      // A "101 Switching Protocols" reply raises neither a response nor an error.
      sent.on("upgrade", (_response, socket) => {
        socket.destroy();
        reject(new PageError("unreachable"));
      });
      signal.addEventListener("abort", () => reject(new PageError(stopped(signal))));
    } catch (error) {
      fail(error as Error);
    }
  });
}

/**
 * The text of a reply, up to the size limit. A page past the limit is cut there, not refused:
 * heavy marketing pages are common and their first megabyte says what the product is.
 */
async function body(
  response: IncomingMessage,
  signal: AbortSignal,
): Promise<{ bytes: Buffer; truncated: boolean }> {
  const encoding = response.headers["content-encoding"]?.trim().toLowerCase();
  const decoder =
    encoding === "gzip"
      ? createGunzip()
      : encoding === "br"
        ? createBrotliDecompress()
        : encoding === "deflate"
          ? createInflate()
          : undefined;
  const stream: Readable = decoder ? response.pipe(decoder) : response;
  const chunks: Buffer[] = [];
  let size = 0;
  let truncated = false;
  try {
    for await (const chunk of stream as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > MAX_PAGE_BYTES) {
        chunks.push(chunk.subarray(0, chunk.length - (size - MAX_PAGE_BYTES)));
        truncated = true;
        break;
      }
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof PageError) throw error;
    throw new PageError(signal.aborted ? stopped(signal) : "unreachable");
  } finally {
    stream.destroy();
    response.destroy();
  }
  return { bytes: Buffer.concat(chunks), truncated };
}

/** The reply's own charset, from its header or else its first meta tag; UTF-8 otherwise. */
function decode(bytes: Buffer, contentType: string): string {
  const named = [
    /charset\s*=\s*["']?([\w.:-]{1,40})/i.exec(contentType)?.[1],
    /<meta[^<>]{0,200}?charset\s*=\s*["']?([\w.:-]{1,40})/i.exec(
      bytes.subarray(0, 4_096).toString("latin1"),
    )?.[1],
  ];
  for (const label of named) {
    if (!label) continue;
    try {
      return new TextDecoder(label).decode(bytes);
    } catch {
      // A charset this runtime does not know: the next one named, then UTF-8.
    }
  }
  return new TextDecoder().decode(bytes);
}

/** Undefined when the page may be read; otherwise the robots.txt line that forbids it. */
async function robotsVerdict(url: URL, options: FetchOptions, signal: AbortSignal) {
  const robots = new URL("/robots.txt", url);
  try {
    const response = await request(robots, options, signal);
    if (response.statusCode !== 200) {
      response.destroy();
      return undefined;
    }
    const parsed = robotsParser(robots.href, (await body(response, signal)).bytes.toString("utf8"));
    if (parsed.isAllowed(url.href, USER_AGENT) !== false) return undefined;
    const line = parsed.getMatchingLineNumber(url.href, USER_AGENT);
    return line > 0 ? `line ${line}` : "a rule for all robots";
  } catch {
    // No readable robots.txt: the page request below applies the same guard and reports why.
    return undefined;
  }
}

async function getHtml(address: string, options: FetchOptions, signal: AbortSignal) {
  let url = parseAddress(address, options);
  // The exception is for an address typed as such: no other page can redirect into it.
  if (url.origin !== options.testOrigin) options = { ...options, testOrigin: undefined };
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const forbidden = await robotsVerdict(url, options, signal);
    if (forbidden) throw new PageError("not-allowed", forbidden);
    const response = await request(url, options, signal);
    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400 && response.headers.location) {
      response.destroy();
      url = parseAddress(response.headers.location, options, url);
      continue;
    }
    if (status !== 200) {
      response.destroy();
      throw new PageError(failureForStatus(status), String(status));
    }
    const type = response.headers["content-type"] ?? "";
    if (!/^text\/html\b/i.test(type)) {
      response.destroy();
      throw new PageError("not-html");
    }
    const { bytes, truncated } = await body(response, signal);
    return { url, text: decode(bytes, type), truncated };
  }
  throw new PageError("unreachable", "too many redirects");
}

const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;

/**
 * A rough nesting depth from the tags alone, cheap enough to run before the real parser. A tag
 * name is a bounded class and nothing may cross a "<", so the match stays linear on hostile input.
 */
function tooDeep(html: string): boolean {
  const open: string[] = [];
  for (const [tag, closing, name] of html.matchAll(/<(\/?)([a-z][a-z0-9:-]*)(?=[\s/>])[^<>]*>/gi)) {
    if (closing) {
      // A closing tag that matches nothing open leaves the depth as it is.
      const at = open.lastIndexOf(name!.toLowerCase());
      if (at >= 0) open.length = at;
    } else if (!tag.endsWith("/>") && !VOID.test(name!)) {
      if (open.push(name!.toLowerCase()) > MAX_DEPTH) return true;
    }
  }
  return false;
}

const SIGN_IN =
  /log\s?in|sign\s?in|anmelden|einloggen|connexion|se connecter|iniciar sesi[oó]n|accedi/i;

function readableText(html: string, url: URL) {
  if (tooDeep(html)) throw new PageError("too-large");
  const page = extractPage(html);
  // A sign-in page says nothing about the product, however it is dressed up.
  const signIn = page.passwordField || SIGN_IN.test(page.title) || SIGN_IN.test(url.pathname);
  if (signIn && page.bodyLength < 800) throw new PageError("login-wall");
  // A page built by scripts has an empty body; a full description still says what it is.
  if (page.bodyLength === 0 && page.describedLength < 200) throw new PageError("too-little-text");
  return page;
}

export async function fetchPage(address: string, options: FetchOptions = {}): Promise<FetchedPage> {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  try {
    const { url, text: html, truncated } = await getHtml(address, options, signal);
    const page = readableText(html, url);
    return {
      ok: true,
      title: page.title,
      text: page.text,
      lang: page.lang,
      finalUrl: url.href,
      links: page.links,
      ...(truncated ? { truncated: true } : {}),
    };
  } catch (error) {
    if (error instanceof PageError) {
      return { ok: false, reason: error.reason, ...(error.detail ? { detail: error.detail } : {}) };
    }
    return { ok: false, reason: signal.aborted ? stopped(signal) : "unreachable" };
  }
}
