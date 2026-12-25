// Attachments to a help case. The file is untrusted: its type comes from its bytes, its size is
// limited before and after unpacking, files that can run something are refused, and only the
// bytes and a plain name are kept. This is a deny-list, not a virus scanner (T-047, O7).
import { inflateRawSync, inflateSync } from "node:zlib";

/** The host accepts request bodies up to 4.5 MB, so 4 MiB of file. */
export const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
/** Everything a file may unpack to, all streams or entries together. */
export const MAX_UNPACKED_BYTES = 32 * 1024 * 1024;

export type Kind = "pdf" | "docx";
export type AttachmentFailure =
  "empty" | "too-large" | "wrong-type" | "active-content" | "unreadable";
export type Attachment =
  { ok: true; kind: Kind; name: string } | { ok: false; reason: AttachmentFailure };

const refuse = (reason: AttachmentFailure): Attachment => ({ ok: false, reason });

/** Thrown inside the checks and turned into a refusal. */
class Refusal extends Error {
  constructor(readonly reason: AttachmentFailure) {
    super(reason);
  }
}

/** A plain name for the file, ending in the extension its bytes call for. */
function plainName(raw: string, kind: Kind): string {
  const last = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = last
    // Control characters, and the ones that reorder or hide text.
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu, "")
    .replace(/\.[^.]*$/u, "")
    .replace(/[^\p{L}\p{N} ._()-]/gu, "_")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 76);
  return `${cleaned || "document"}.${kind}`;
}

/** A name sent in a header: percent-encoded, short, "" when it cannot be read. */
export function decodeFileName(header: string | null): string {
  if (!header) return "";
  try {
    return decodeURIComponent(header.slice(0, 1_000)).slice(0, 200);
  } catch {
    return "";
  }
}

// ---- PDF ----

const ACTIVE_NAME =
  /\/(JavaScript|JS|Launch|EmbeddedFiles?|AA|RichMedia|XFA|Encrypt)(?![A-Za-z0-9])/;
/** Filters of images, scans and text that hold no names we must read. */
const PLAIN_FILTERS = new Set([
  "DCTDecode",
  "DCT",
  "JPXDecode",
  "CCITTFaxDecode",
  "CCF",
  "JBIG2Decode",
  "ASCII85Decode",
  "A85",
  "ASCIIHexDecode",
  "AHx",
  "RunLengthDecode",
  "RL",
  "LZWDecode",
  "LZW",
]);
const FLATE = new Set(["FlateDecode", "Fl"]);

/** Names written with #xx escapes mean the same name. */
const unescapeNames = (text: string) =>
  text.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

/**
 * An open-action that is an action or points at one (a plain page destination is an array).
 * Found by walking, not by one pattern, so a long run of look-alikes cannot make it slow.
 */
function openActionActive(text: string): boolean {
  // A file has one open-action; a pile of them is built to make this slow, and is refused.
  if (text.split("/OpenAction", 9).length > 8) return true;
  const known = new Map<string, number>();
  for (let at = text.indexOf("/OpenAction"); at >= 0; at = text.indexOf("/OpenAction", at + 11)) {
    let i = at + 11;
    const stop = Math.min(text.length, i + 4_096);
    while (i < stop) {
      const c = text[i]!;
      if (c === "%") {
        // A comment runs to the end of its line.
        while (i < stop && text[i] !== "\n" && text[i] !== "\r") i += 1;
      } else if (c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f" || c === "\0") {
        i += 1;
      } else break;
    }
    // What it was too long to look past is not looked past: refused.
    if (i >= stop) return true;
    let target = i;
    const reference = /^(\d+)\s+(\d+)\s+R/.exec(text.slice(i, i + 40));
    if (reference) {
      // Follow the reference to the object it names; an array there is a plain destination.
      const key = `${reference[1]} ${reference[2]}`;
      if (!known.has(key)) {
        const header = new RegExp(`(?<![0-9])${reference[1]}\\s+${reference[2]}\\s+obj\\s*`).exec(
          text,
        );
        known.set(key, header ? header.index + header[0].length : -1);
      }
      target = known.get(key)!;
      if (target < 0) return true;
    }
    if (text[target] === "[") continue;
    // An action that only moves inside the document is not one that runs anything.
    if (
      text.startsWith("<<", target) &&
      /^<<[^>]{0,300}\/S\s*\/GoTo(?![A-Za-z])/.test(text.slice(target, target + 400)) &&
      !/\/Next/.test(text.slice(target, target + 400))
    )
      continue;
    return true;
  }
  return false;
}

const looksActive = (text: string) => {
  const plain = unescapeNames(text);
  return ACTIVE_NAME.test(plain) || openActionActive(plain);
};

/** Mostly printable characters: text, not the bytes of an image or a font. */
function textLike(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  let printable = 0;
  for (const b of bytes)
    if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126)) printable += 1;
  return printable / bytes.length >= 0.9;
}

/** ASCII85 text to bytes; nothing once the output would pass the limit. */
function ascii85(data: Uint8Array, limit: number): Buffer {
  const text = Buffer.from(data).toString("latin1").replace(/\s+/g, "");
  const end = text.indexOf("~>");
  const body = (end < 0 ? text : text.slice(0, end)).replace(/^<~/, "");
  const out: number[] = [];
  let group: number[] = [];
  const flush = (size: number) => {
    let value = 0;
    for (let i = 0; i < 5; i += 1) value = value * 85 + ((group[i] ?? 84) as number);
    for (let i = 0; i < size; i += 1) out.push((value / 256 ** (3 - i)) & 0xff);
    group = [];
  };
  for (const char of body) {
    if (out.length > limit) throw new Refusal("unreadable");
    if (char === "z" && group.length === 0) out.push(0, 0, 0, 0);
    else {
      const digit = char.charCodeAt(0) - 33;
      if (digit < 0 || digit > 84) throw new Refusal("unreadable");
      group.push(digit);
      if (group.length === 5) flush(4);
    }
  }
  if (group.length === 1) throw new Refusal("unreadable");
  if (group.length > 1) flush(group.length - 1);
  return Buffer.from(out);
}

/** Hexadecimal text to bytes. */
function asciiHex(data: Uint8Array): Buffer {
  const text = Buffer.from(data).toString("latin1");
  const end = text.indexOf(">");
  const hex = (end < 0 ? text : text.slice(0, end)).replace(/\s+/g, "");
  if (/[^0-9a-fA-F]/.test(hex)) throw new Refusal("unreadable");
  return Buffer.from(hex.length % 2 ? hex + "0" : hex, "hex");
}

function checkPdf(file: Buffer): void {
  const text = file.toString("latin1");
  // What is searched for names we refuse: all text outside streams (dictionaries included), the
  // text of content and object streams (inflated when Flate), never the bytes of images and fonts.
  const scanned: string[] = [];
  let budget = MAX_UNPACKED_BYTES;
  let at = 0;
  // Every keyword that starts a stream, however it is spelled around.
  const open = /(?<![A-Za-z0-9])stream[ \t]*(?:\r\n|\r|\n)/g;
  for (let found = open.exec(text); found; found = open.exec(text)) {
    // The keyword must follow the end of a dictionary. Anything else (a comment mark on the
    // line, text in between) is a stream this check cannot classify, so the file is refused.
    if (!/>>\s*$/.test(text.slice(Math.max(0, found.index - 64), found.index)))
      throw new Refusal("unreadable");
    // The line of the keyword: looked for nearby only, so a file with no line ends stays fast.
    const near = text.slice(Math.max(0, found.index - 4_096), found.index);
    const lineStart = Math.max(near.lastIndexOf("\n"), near.lastIndexOf("\r")) + 1;
    if (near.slice(lineStart).includes("%")) throw new Refusal("unreadable");
    // Everything since the last real stream ended holds this stream's dictionary, whatever
    // strings or look-alike keywords it contains; it is read whole, once.
    const region = unescapeNames(text.slice(at, found.index));
    scanned.push(region);
    const start = found.index + found[0].length;
    const end = text.indexOf("endstream", start);
    // An unterminated stream is not a file we can read, and rescanning for it would be quadratic.
    if (end < 0) throw new Refusal("unreadable");
    const filters: string[] = [];
    const mentions = [...region.matchAll(/\/Filter/g)];
    // A stream has one filter entry; a pile of them is built to be slow.
    if (mentions.length > 64) throw new Refusal("unreadable");
    for (const mention of mentions) {
      // Anything but a plain name or a plain array of names (an indirect reference, a comment
      // inside) cannot be read, so it is refused.
      const written = /^\/Filter\s*(\[[^\]%]*\]|\/[A-Za-z0-9._-]+)(?![A-Za-z0-9%])/.exec(
        region.slice(mention.index, mention.index + 400),
      );
      if (!written) throw new Refusal("active-content");
      const names = [...written[1]!.matchAll(/\/([A-Za-z0-9._-]+)/g)].map((m) => m[1]!);
      // A signature handler (`/Adobe.PPKLite`) is a name with a dot: no stream filter has one.
      if (names.some((n) => n.includes("."))) continue;
      filters.push(...names);
    }
    if (filters.some((f) => !FLATE.has(f) && !PLAIN_FILTERS.has(f)))
      throw new Refusal("active-content");
    // An object stream holds objects: it is read whatever it looks like, and only plain or Flate.
    const objects = /\/ObjStm/.test(region);
    if (objects) {
      const plain = filters.length === 0 || (filters.length === 1 && FLATE.has(filters[0]!));
      if (!plain || /\/DecodeParms|\/Predictor/.test(region)) throw new Refusal("active-content");
    }
    // The filters are undone in order; an image or scan encoding ends it (nothing to read there).
    // A stream with nothing in it (or only its line end) has nothing to read.
    let body: Buffer | undefined = /^[\r\n]{0,2}$/.test(text.slice(start, end))
      ? undefined
      : file.subarray(start, end);
    for (const filter of filters) {
      if (!body) break;
      if (FLATE.has(filter)) {
        try {
          body = inflateSync(body, { maxOutputLength: Math.max(budget, 1) });
        } catch {
          throw new Refusal("unreadable");
        }
      } else if (filter === "ASCII85Decode" || filter === "A85") body = ascii85(body, budget);
      else if (filter === "ASCIIHexDecode" || filter === "AHx") body = asciiHex(body);
      else body = undefined;
      if (body) budget -= body.length;
      if (budget < 0) throw new Refusal("unreadable");
    }
    if (body && (objects || textLike(body))) scanned.push(body.toString("latin1"));
    at = end;
    open.lastIndex = end;
  }
  scanned.push(text.slice(at));
  if (looksActive(scanned.join("\n"))) throw new Refusal("active-content");
}

// ---- Word ----

interface Entry {
  name: string;
  method: number;
  size: number;
  packed: number;
  start: number;
}

/** The entries of a zip, or nothing when its directory is not sound. */
function zipEntries(file: Buffer): Entry[] | undefined {
  try {
    const end = file.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (end < 0 || end + 22 > file.length) return undefined;
    const count = file.readUInt16LE(end + 10);
    let at = file.readUInt32LE(end + 16);
    const entries: Entry[] = [];
    for (let i = 0; i < count; i += 1) {
      if (at + 46 > file.length || file.readUInt32LE(at) !== 0x02014b50) return undefined;
      const nameLength = file.readUInt16LE(at + 28);
      const name = file.toString("utf8", at + 46, at + 46 + nameLength);
      const header = file.readUInt32LE(at + 42);
      if (header + 30 > file.length) return undefined;
      const start = header + 30 + file.readUInt16LE(header + 26) + file.readUInt16LE(header + 28);
      const packed = file.readUInt32LE(at + 20);
      if (start + packed > file.length) return undefined;
      entries.push({
        name,
        method: file.readUInt16LE(at + 10),
        size: file.readUInt32LE(at + 24),
        packed,
        start,
      });
      at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
    }
    return entries;
  } catch {
    return undefined;
  }
}

/** Character references, so `attached&#84;emplate` reads as it would to a parser. */
const decodeEntities = (text: string) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) =>
      String.fromCodePoint(Math.min(parseInt(h, 16), 0x10ffff)),
    )
    .replace(/&#(\d+);/g, (_, d: string) =>
      String.fromCodePoint(Math.min(parseInt(d, 10), 0x10ffff)),
    );

const ACTIVE_PART = /(^|\/)(vbaProject[^/]*|vbaData[^/]*)$|^word\/(embeddings|activeX)\//i;
/** Content types that mean macros or controls, whatever the part is called. */
const ACTIVE_TYPES = /vbaProject|macroEnabled|activeX|oleObject/i;
const ACTIVE_RELATION =
  /Type\s*=\s*(["'])[^"']*(attachedTemplate|oleObject|subDocument|frame|vbaProject|vbaData|activeX|relationships\/package(?=["']))/i;

function checkDocx(file: Buffer, entries: Entry[]): void {
  if (!entries.some((e) => e.name === "word/document.xml")) throw new Refusal("wrong-type");
  if (entries.some((e) => ACTIVE_PART.test(e.name))) throw new Refusal("active-content");
  // The sizes the zip claims, together, must fit the budget; what is read is limited again.
  if (entries.reduce((sum, e) => sum + e.size, 0) > MAX_UNPACKED_BYTES)
    throw new Refusal("unreadable");
  // A document has a few hundred parts at most; thousands of them are built to be slow.
  if (entries.length > 2_000) throw new Refusal("unreadable");
  if (entries.filter((e) => /\.rels$/i.test(e.name)).length > 64) throw new Refusal("unreadable");
  // Two entries with one name or one body are a trick, not a document.
  if (new Set(entries.map((e) => e.name)).size !== entries.length) throw new Refusal("unreadable");
  if (new Set(entries.map((e) => e.start)).size !== entries.length) throw new Refusal("unreadable");
  // One budget for what is actually unpacked, whatever the zip claims.
  let budget = MAX_UNPACKED_BYTES;
  for (const entry of entries.filter(
    (e) => /\.rels$/i.test(e.name) || e.name.toLowerCase() === "[content_types].xml",
  )) {
    const data = file.subarray(entry.start, entry.start + entry.packed);
    let bytes: Buffer;
    try {
      bytes =
        entry.method === 0 ? data : inflateRawSync(data, { maxOutputLength: Math.max(budget, 1) });
    } catch {
      throw new Refusal("unreadable");
    }
    budget -= bytes.length;
    if (budget < 0) throw new Refusal("unreadable");
    // UTF-16 would hide the words from the check.
    if (bytes.includes(0)) throw new Refusal("unreadable");
    // XML means the same by a character written as an entity.
    const xml = decodeEntities(bytes.toString("utf8"));
    if (ACTIVE_RELATION.test(xml) || ACTIVE_TYPES.test(xml)) throw new Refusal("active-content");
  }
}

/** Decides what an uploaded file is, from its bytes, and whether it may be kept. */
export function checkAttachment(bytes: Uint8Array, name: string): Attachment {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (file.length === 0) return refuse("empty");
  if (file.length > MAX_ATTACHMENT_BYTES) return refuse("too-large");
  const isPdf = file.subarray(0, 5).toString("latin1") === "%PDF-";
  const isZip = file.subarray(0, 4).toString("latin1") === "PK\x03\x04";
  try {
    if (isPdf) {
      checkPdf(file);
      return { ok: true, kind: "pdf", name: plainName(name, "pdf") };
    }
    if (isZip) {
      const entries = zipEntries(file);
      if (!entries) return refuse("wrong-type");
      checkDocx(file, entries);
      return { ok: true, kind: "docx", name: plainName(name, "docx") };
    }
    return refuse("wrong-type");
  } catch (error) {
    return refuse(error instanceof Refusal ? error.reason : "unreadable");
  }
}

/** The request body as bytes, or nothing as soon as it passes the limit. */
export async function readBytesLimited(
  request: Request,
  limit: number,
): Promise<Buffer | undefined> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > limit) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const TYPES: Record<Kind, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

/** A stored file as a download: never shown in the page, never guessed at, never cached. */
export function fileResponse(file: { name: string; kind: Kind; data: Buffer }): Response {
  const ascii = file.name.replace(/[^A-Za-z0-9._-]/g, "_");
  const encoded = encodeURIComponent(file.name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16)}`,
  );
  return new Response(new Uint8Array(file.data), {
    headers: {
      "content-type": TYPES[file.kind],
      "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`,
      "content-length": String(file.data.length),
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox",
      "cache-control": "private, no-store",
    },
  });
}
