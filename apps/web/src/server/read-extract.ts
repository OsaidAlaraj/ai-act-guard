// Turns one fetched HTML page into the text the reader is given (T-026). Pure: no network.
// Everything here is a stranger's page: it is cut down to plain text and never rendered.
import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

/** The longest heading, description or structured-data line kept. */
const LINE_LIMIT = 300;
const MAX_HEADINGS = 40;
const MAX_LINKS = 300;
/** Below this the cleaned page text is nearly empty and the article reader is tried instead. */
const THIN_BODY = 40;

export interface PageLink {
  readonly href: string;
  readonly text: string;
}

export interface Extracted {
  readonly title: string;
  /** Title, descriptions, structured data and headings, then the page text. */
  readonly text: string;
  /** The page's own language code (`lang` attribute), when it looks like one. */
  readonly lang: string;
  readonly links: readonly PageLink[];
  /** The page asks for a password. */
  readonly passwordField: boolean;
  /** Characters of real page text, without the outline lines. */
  readonly bodyLength: number;
}

const squash = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();
const clip = (text: string | null | undefined) => squash(text).slice(0, LINE_LIMIT);

/** `lang` is page-written: only a short language tag is passed on. */
function languageOf(value: string | null | undefined): string {
  const tag = squash(value).toLowerCase();
  return /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(tag) ? tag : "";
}

const BLOCK = new Set(
  "address article aside blockquote br dd details div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tr ul".split(
    " ",
  ),
);
/** Parts of a page that are about the website, not the product. */
const BOILERPLATE =
  "script, style, noscript, template, svg, iframe, canvas, nav, footer, aside, select, option, " +
  "[hidden], [aria-hidden='true'], [role='navigation'], [role='contentinfo'], [role='dialog'], " +
  "[style*='display:none'], [style*='display: none']";
const CONSENT = /cookie|consent|gdpr|onetrust|didomi|usercentrics|cmp-|privacy-?banner/i;

/** Structured data worth reading: what the business says it is and does. */
function structuredData(value: unknown, into: string[], depth = 0): void {
  if (depth > 4 || value === null || typeof value !== "object") return;
  if (Array.isArray(value)) {
    for (const item of value.slice(0, 20)) structuredData(item, into, depth + 1);
    return;
  }
  const node = value as Record<string, unknown>;
  const type = [node["@type"]].flat().join(" ");
  if (
    /Organization|Product|SoftwareApplication|WebApplication|WebSite|Service|Corporation/i.test(
      type,
    )
  ) {
    for (const key of ["name", "description", "applicationCategory", "slogan"]) {
      const text = node[key];
      if (typeof text === "string" && squash(text)) into.push(`${key}: ${clip(text)}`);
    }
  }
  for (const child of Object.values(node)) structuredData(child, into, depth + 1);
}

function jsonLd(document: Document): string[] {
  const lines: string[] = [];
  for (const script of document.querySelectorAll("script[type='application/ld+json']")) {
    try {
      structuredData(JSON.parse(script.textContent ?? ""), lines);
    } catch {
      // Page-written JSON that does not parse is simply not read.
    }
  }
  return lines.slice(0, 12);
}

function meta(document: Document, ...names: string[]): string[] {
  const found: string[] = [];
  for (const name of names) {
    const node = document.querySelector(`meta[name='${name}'], meta[property='${name}']`);
    const text = clip(node?.getAttribute("content"));
    if (text) found.push(text);
  }
  return found;
}

function links(document: Document): PageLink[] {
  const found: PageLink[] = [];
  for (const anchor of document.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href") ?? "";
    if (!href || href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) continue;
    found.push({ href, text: clip(anchor.textContent) });
    if (found.length >= MAX_LINKS) break;
  }
  return found;
}

/** Visible text with a line break between blocks, repeated lines (carousels) kept once. */
function bodyText(root: Element): string {
  const lines: string[] = [];
  let line = "";
  const flush = () => {
    const text = squash(line);
    if (text) lines.push(text);
    line = "";
  };
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      line += ` ${node.textContent ?? ""}`;
      return;
    }
    if (node.nodeType !== 1) return;
    const element = node as Element;
    const tag = element.tagName.toLowerCase();
    if (BLOCK.has(tag)) flush();
    for (const child of element.childNodes) walk(child);
    if (BLOCK.has(tag)) flush();
  };
  walk(root);
  flush();
  const seen = new Set<string>();
  return lines
    .filter((text) => {
      if (text.length < 20) return true;
      if (seen.has(text)) return false;
      seen.add(text);
      return true;
    })
    .join("\n");
}

/** The parser needs a document: a page served without its <html> tag is wrapped in one. */
const whole = (html: string) =>
  /<html[\s>]/i.test(html) ? html : `<html><body>${html}</body></html>`;

export function extractPage(source: string): Extracted {
  const html = whole(source);
  const { document } = parseHTML(html);
  const lang = languageOf(document.documentElement?.getAttribute("lang"));
  const title = clip(document.querySelector("title")?.textContent);
  const description = meta(document, "description", "og:description", "twitter:description");
  const ogTitle = meta(document, "og:title", "og:site_name");
  const structured = jsonLd(document);
  const found = links(document);
  const passwordField = document.querySelector("input[type='password']") !== null;

  // The article reader works on its own copy: it removes parts of the page as it goes.
  const copy = parseHTML(html).document;
  let article = "";
  try {
    article = squash(new Readability(copy as unknown as Document).parse()?.textContent);
  } catch {
    // A page the article reader cannot handle still has its own text below.
  }

  for (const node of [...document.querySelectorAll(BOILERPLATE)]) node.remove();
  for (const node of [...document.querySelectorAll("[id], [class]")]) {
    const marks = `${node.getAttribute("id") ?? ""} ${node.getAttribute("class") ?? ""}`;
    if (CONSENT.test(marks)) node.remove();
  }
  const root = document.body ?? document.documentElement;
  const cleaned = root ? bodyText(root) : "";
  const headings = [
    ...new Set(
      [...document.querySelectorAll("h1, h2, h3")].map((heading) => clip(heading.textContent)),
    ),
  ]
    .filter(Boolean)
    .slice(0, MAX_HEADINGS);

  const body = squash(cleaned).length >= THIN_BODY ? cleaned : article || cleaned;
  const outline = [
    ...new Set([
      ...(title ? [`Title: ${title}`] : []),
      ...ogTitle.map((text) => `Site: ${text}`),
      ...description.map((text) => `Description: ${text}`),
      ...structured,
      ...headings.map((text) => `Heading: ${text}`),
    ]),
  ];
  return {
    title,
    lang,
    links: found,
    passwordField,
    bodyLength: squash(body).length,
    text: [...outline, body].filter(Boolean).join("\n"),
  };
}

/** Words in a link's text or path that point at a page that says what the product is. */
const WANTED =
  /product|platform|solution|feature|how[- ]it[- ]works|use[- ]?case|capabilit|technology|about|company|pricing|plans|security|trust|safety|responsible|ethic|docs|documentation|ai\b|produkt|l[oö]sung|funktion|preise|[uü]ber[- ]uns|sicherheit|fonctionnalit|solution|tarif|[àa][- ]propos|s[ée]curit|producto|soluci|funcion|precio|nosotros|seguridad|prodotto|prezzi|chi[- ]siamo/i;
/** Pages that are about the visitor, not the product. */
const SKIPPED =
  /log-?in|sign-?(in|up)|register|cart|checkout|account|password|careers?|jobs?|press|blog|news|legal|privacy|terms|cookie|impressum|datenschutz|contact|support|help|status|download|\.(pdf|png|jpe?g|gif|svg|zip|webp|mp4|xml|json|docx?|xlsx?)(\?|$)/i;

/**
 * Up to `max` pages of the same website that most likely describe the product, best first.
 * Same host (or its `www.` twin) only; a link into another language of the site is not followed.
 */
export function chooseLinks(base: URL, candidates: readonly PageLink[], max: number): URL[] {
  const host = (url: URL) => url.hostname.replace(/^www\./, "");
  const locale = (url: URL) =>
    /^\/([a-z]{2})(?:[-_][a-z]{2})?(?:\/|$)/i.exec(url.pathname)?.[1]?.toLowerCase();
  const own = locale(base);
  const scored = new Map<string, { url: URL; score: number }>();
  for (const { href, text } of candidates) {
    let url: URL;
    try {
      url = new URL(href, base);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(url.protocol) || host(url) !== host(base) || url.port !== base.port)
      continue;
    url.hash = "";
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path === (base.pathname.replace(/\/+$/, "") || "/") && url.search === base.search) continue;
    if (SKIPPED.test(path) || SKIPPED.test(text)) continue;
    // Another language of the same site would repeat the page; a path with no locale is fine.
    const other = locale(url);
    if (other && other !== own) continue;
    const words = `${path.replace(/[-_/]/g, " ")} ${text}`;
    if (!WANTED.test(words)) continue;
    // A short path ("/product") is a section of the site; a deep one is usually an article.
    const depth = path.split("/").filter(Boolean).length;
    const score = 10 - Math.min(depth, 6) + (WANTED.test(text) ? 2 : 0);
    const held = scored.get(url.href);
    if (!held || held.score < score) scored.set(url.href, { url, score });
  }
  return [...scored.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((entry) => entry.url);
}
