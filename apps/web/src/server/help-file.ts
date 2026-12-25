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
/** An open-action that is an action or points at one; a plain page destination is an array. */
const ACTIVE_OPEN = /\/OpenAction(?:\s|%[^\r\n]*[\r\n])*(<<|\d+\s+\d+\s+R)/;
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

const looksActive = (text: string) => {
  const plain = unescapeNames(text);
  return ACTIVE_NAME.test(plain) || ACTIVE_OPEN.test(plain);
};

/** Mostly printable characters: text, not the bytes of an image or a font. */
function textLike(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return false;
  let printable = 0;
  for (const b of bytes)
    if (b === 9 || b === 10 || b === 13 || (b >= 32 && b <= 126)) printable += 1;
  return printable / bytes.length >= 0.9;
}

/** How far back from a stream's keyword its dictionary may start. A larger one is not read. */
const DICT_WINDOW = 65_536;
/** A dictionary longer than this is not read: real ones are a few hundred bytes. */
const MAX_DICT = 16_384;

function checkPdf(file: Buffer): void {
  const text = file.toString("latin1");
  // What is searched for names we refuse: all text outside streams, every dictionary, the text
  // of content and object streams (inflated when Flate), never the bytes of images and fonts.
  const scanned: string[] = [];
  let budget = MAX_UNPACKED_BYTES;
  let at = 0;
  const open = /(?<!end)stream\r?\n/g;
  for (let found = open.exec(text); found; found = open.exec(text)) {
    // A keyword that follows a comment mark on its line, or does not follow the end of a
    // dictionary, is not a stream: it stays text, and is searched like text.
    const line = text.slice(text.lastIndexOf("\n", found.index - 1) + 1, found.index);
    const before = text.slice(Math.max(0, found.index - 8), found.index);
    if (line.includes("%") || !/>>\s*$/.test(before)) continue;
    scanned.push(text.slice(at, found.index));
    const start = found.index + found[0].length;
    const end = text.indexOf("endstream", start);
    // An unterminated stream is not a file we can read, and rescanning for it would be quadratic.
    if (end < 0) throw new Refusal("unreadable");
    const window = text.slice(Math.max(0, found.index - DICT_WINDOW), found.index);
    const objectAt = window.lastIndexOf("obj");
    // No object start in a whole window: the dictionary is too long to read.
    if (objectAt < 0 && window.length >= DICT_WINDOW) throw new Refusal("unreadable");
    const dict = unescapeNames(window.slice(Math.max(objectAt, 0)));
    if (dict.length > MAX_DICT) throw new Refusal("unreadable");
    let filters: string[] = [];
    if (/\/Filter/.test(dict)) {
      // Anything but a plain name or a plain array of names (an indirect reference, a comment
      // inside) cannot be read, so it is refused.
      const written = /\/Filter\s*(\[[^\]%]*\]|\/[A-Za-z0-9]+)(?![A-Za-z0-9%])/.exec(dict);
      if (!written) throw new Refusal("active-content");
      filters = [...written[1]!.matchAll(/\/([A-Za-z0-9]+)/g)].map((m) => m[1]!);
    }
    if (filters.some((f) => !FLATE.has(f) && !PLAIN_FILTERS.has(f)))
      throw new Refusal("active-content");
    // An object stream holds objects: it is read whatever it looks like.
    const objects = /\/Type\s*\/ObjStm/.test(dict);
    let body: Buffer | undefined = file.subarray(start, end);
    if (filters.some((f) => FLATE.has(f))) {
      // Flate with anything else in front of it cannot be read here.
      if (filters.length !== 1) throw new Refusal("active-content");
      try {
        body = inflateSync(body, { maxOutputLength: Math.max(budget, 1) });
        budget -= body.length;
      } catch {
        throw new Refusal("unreadable");
      }
    } else if (filters.length > 0) {
      body = undefined; // an image or a scan in its own encoding
    }
    if (body && (objects || textLike(body))) scanned.push(body.toString("latin1"));
    scanned.push(dict);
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

const ACTIVE_PART = /(^|\/)(vbaProject[^/]*|vbaData[^/]*)$|^word\/(embeddings|activeX)\//i;
/** Content types that mean macros or controls, whatever the part is called. */
const ACTIVE_TYPES = /vbaProject|macroEnabled|activeX|oleObject/i;
const ACTIVE_RELATION =
  /Type\s*=\s*(["'])[^"']*(attachedTemplate|oleObject|subDocument|frame|vbaProject|vbaData|activeX)/i;

function checkDocx(file: Buffer, entries: Entry[]): void {
  if (!entries.some((e) => e.name === "word/document.xml")) throw new Refusal("wrong-type");
  if (entries.some((e) => ACTIVE_PART.test(e.name))) throw new Refusal("active-content");
  // The sizes the zip claims, together, must fit the budget; what is read is limited again.
  if (entries.reduce((sum, e) => sum + e.size, 0) > MAX_UNPACKED_BYTES)
    throw new Refusal("unreadable");
  // Two entries with one name or one body are a trick, not a document.
  if (new Set(entries.map((e) => e.name)).size !== entries.length) throw new Refusal("unreadable");
  if (new Set(entries.map((e) => e.start)).size !== entries.length) throw new Refusal("unreadable");
  // One budget for what is actually unpacked, whatever the zip claims.
  let budget = MAX_UNPACKED_BYTES;
  for (const entry of entries.filter(
    (e) => e.name.endsWith(".rels") || e.name === "[Content_Types].xml",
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
    // UTF-16 would hide the words from the check.
    if (bytes.includes(0)) throw new Refusal("unreadable");
    const xml = bytes.toString("utf8");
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
