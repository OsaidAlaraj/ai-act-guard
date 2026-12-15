// Reads one public page a stranger typed in. The address and the page are both untrusted:
// http(s) only, no private addresses (checked on every hop), size and time limits, HTML only.
import { Agent as HttpAgent, get as httpGet, type IncomingMessage } from "node:http";
import { get as httpsGet } from "node:https";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";
import { RequestFilteringHttpAgent, RequestFilteringHttpsAgent } from "request-filtering-agent";
import robotsParser from "robots-parser";

export const MAX_PAGE_BYTES = 1_000_000;
const TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 3;
/** Parsing is synchronous and its cost grows with nesting, so deeply nested pages are refused. */
const MAX_DEPTH = 500;
const USER_AGENT = "AIActGuard/0.1 (reads one page on request)";

export type FetchFailure =
  "bad-address" | "blocked" | "too-large" | "not-html" | "not-allowed" | "unreachable";

export type FetchedPage =
  | { readonly ok: true; readonly title: string; readonly text: string }
  | { readonly ok: false; readonly reason: FetchFailure };

export interface FetchOptions {
  /** Ends the read when the caller has given up. */
  readonly signal?: AbortSignal | undefined;
  /** One exact origin the private-address guard lets through: the local test page. */
  readonly testOrigin?: string | undefined;
  readonly timeoutMs?: number;
}

class PageError extends Error {
  constructor(readonly reason: FetchFailure) {
    super(reason);
  }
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
      reject(new PageError(/not allowed/i.test(error.message) ? "blocked" : "unreachable"));
    try {
      const send = secure ? httpsGet : httpGet;
      const headers = { "user-agent": USER_AGENT, accept: "text/html,text/plain" };
      const sent = send(url, { agent, signal, headers }, resolve).on("error", fail);
      // A "101 Switching Protocols" reply raises neither a response nor an error.
      sent.on("upgrade", (_response, socket) => {
        socket.destroy();
        reject(new PageError("unreachable"));
      });
      signal.addEventListener("abort", () => reject(new PageError("unreachable")));
    } catch (error) {
      fail(error as Error);
    }
  });
}

async function body(response: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_PAGE_BYTES) throw new PageError("too-large");
    chunks.push(chunk);
  }
  return decode(Buffer.concat(chunks), response.headers["content-encoding"]);
}

function decode(raw: Buffer, header: string | undefined): string {
  const encoding = header?.trim().toLowerCase();
  const limit = { maxOutputLength: MAX_PAGE_BYTES };
  if (encoding === "gzip") return gunzipSync(raw, limit).toString("utf8");
  if (encoding === "br") return brotliDecompressSync(raw, limit).toString("utf8");
  if (encoding === "deflate") return inflateSync(raw, limit).toString("utf8");
  return raw.toString("utf8");
}

async function allowedByRobots(url: URL, options: FetchOptions, signal: AbortSignal) {
  const robots = new URL("/robots.txt", url);
  try {
    const response = await request(robots, options, signal);
    if (response.statusCode !== 200) {
      response.destroy();
      return true;
    }
    return (
      robotsParser(robots.href, await body(response)).isAllowed(url.href, USER_AGENT) !== false
    );
  } catch {
    // No readable robots.txt: the page request below applies the same guard and reports why.
    return true;
  }
}

async function getHtml(address: string, options: FetchOptions, signal: AbortSignal) {
  let url = parseAddress(address, options);
  // The exception is for an address typed as such: no other page can redirect into it.
  if (url.origin !== options.testOrigin) options = { ...options, testOrigin: undefined };
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!(await allowedByRobots(url, options, signal))) throw new PageError("not-allowed");
    const response = await request(url, options, signal);
    const status = response.statusCode ?? 0;
    if (status >= 300 && status < 400 && response.headers.location) {
      response.destroy();
      url = parseAddress(response.headers.location, options, url);
      continue;
    }
    if (status !== 200) {
      response.destroy();
      throw new PageError("unreachable");
    }
    if (!/^text\/html\b/i.test(response.headers["content-type"] ?? "")) {
      response.destroy();
      throw new PageError("not-html");
    }
    return body(response);
  }
  throw new PageError("unreachable");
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

/** The main text of a page. Hidden text can survive, so nothing read here is trusted. */
function readableText(html: string): { title: string; text: string } {
  if (tooDeep(html)) throw new PageError("too-large");
  const { document } = parseHTML(html);
  const article = new Readability(document as unknown as Document).parse();
  const text = (article?.textContent ?? "").trim();
  if (!text) throw new PageError("not-html");
  return { title: article?.title ?? "", text };
}

export async function fetchPage(address: string, options: FetchOptions = {}): Promise<FetchedPage> {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  try {
    return { ok: true, ...readableText(await getHtml(address, options, signal)) };
  } catch (error) {
    // zlib throws a RangeError when the unpacked page passes the limit.
    if (error instanceof RangeError) return { ok: false, reason: "too-large" };
    return { ok: false, reason: error instanceof PageError ? error.reason : "unreachable" };
  }
}
