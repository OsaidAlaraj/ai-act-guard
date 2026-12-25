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
const ACTIVE_OPEN = /\/OpenAction\s*(<<|\d+\s+\d+\s+R)/;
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

function checkPdf(file: Buffer): void {
  const text = file.toString("latin1");
  const outside: string[] = [];
  let budget = MAX_UNPACKED_BYTES;
  let at = 0;
  const open = /(?<!end)stream\r?\n/g;
  for (let found = open.exec(text); found; found = open.exec(text)) {
    outside.push(text.slice(at, found.index));
    const start = found.index + found[0].length;
    const end = text.indexOf("endstream", start);
    const stop = end < 0 ? text.length : end;
    // The dictionary sits between the last end of an object and this keyword.
    const from = Math.max(
      text.lastIndexOf("endstream", found.index),
      text.lastIndexOf("endobj", found.index),
      0,
    );
    const dict = text.slice(from, found.index);
    const objectStream = /\/Type\s*\/ObjStm/.test(unescapeNames(dict));
    const filters = [
      ...(/\/Filter\s*(\[[^\]]*\]|\/[A-Za-z0-9]+)/.exec(dict)?.[1] ?? "").matchAll(
        /\/([A-Za-z0-9]+)/g,
      ),
    ].map((m) => m[1]!);
    const unknown = filters.some((f) => !FLATE.has(f) && !PLAIN_FILTERS.has(f));
    if (unknown) throw new Refusal("active-content");
    if (filters.length === 1 && FLATE.has(filters[0]!)) {
      let inflated: Buffer;
      try {
        inflated = inflateSync(file.subarray(start, stop), {
          maxOutputLength: Math.max(budget, 1),
        });
      } catch (error) {
        throw new Refusal(error instanceof RangeError ? "unreadable" : "unreadable");
      }
      budget -= inflated.length;
      if (budget < 0) throw new Refusal("unreadable");
      outside.push(inflated.toString("latin1"));
    } else if (objectStream) {
      // An object stream holds objects; unless it is plain text or Flate, it cannot be read.
      if (filters.length > 0) throw new Refusal("active-content");
      outside.push(text.slice(start, stop));
    }
    at = end < 0 ? text.length : end;
  }
  outside.push(text.slice(at));
  if (looksActive(outside.join("\n"))) throw new Refusal("active-content");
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
const ACTIVE_RELATION = /Type="[^"]*(attachedTemplate|oleObject|subDocument|frame)[^"]*"/i;

function checkDocx(file: Buffer, entries: Entry[]): void {
  if (!entries.some((e) => e.name === "word/document.xml")) throw new Refusal("wrong-type");
  if (entries.some((e) => ACTIVE_PART.test(e.name))) throw new Refusal("active-content");
  // The sizes the zip claims, together, must fit the budget; what is read is limited again.
  if (entries.reduce((sum, e) => sum + e.size, 0) > MAX_UNPACKED_BYTES)
    throw new Refusal("unreadable");
  for (const entry of entries.filter((e) => e.name.endsWith(".rels"))) {
    const data = file.subarray(entry.start, entry.start + entry.packed);
    let xml: string;
    try {
      xml = (
        entry.method === 0 ? data : inflateRawSync(data, { maxOutputLength: MAX_UNPACKED_BYTES })
      ).toString("utf8");
    } catch {
      throw new Refusal("unreadable");
    }
    if (ACTIVE_RELATION.test(xml)) throw new Refusal("active-content");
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
