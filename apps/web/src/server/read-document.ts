// Text from an uploaded PDF or Word file. The file is untrusted: the type is taken from its bytes,
// sizes are limited before and after unpacking, and only the text is kept.
import { Worker } from "node:worker_threads";
import { inflateRawSync } from "node:zlib";
import { PAGE_TEXT_LIMIT } from "@aag/engine";

export const MAX_FILE_BYTES = 2_000_000;
const MAX_UNPACKED_BYTES = 8_000_000;
const MAX_PDF_PAGES = 50;
/** Parsing that runs longer than this, or grows past this much heap, is stopped. */
const PDF_TIMEOUT_MS = 8_000;
const PDF_HEAP_MB = 128;

export type DocumentFailure = "too-large" | "wrong-type" | "unreadable";

export type ReadDocument =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: DocumentFailure };

/** The body of a .docx: one entry of its zip, unpacked with a hard output limit. */
function docxXml(file: Buffer): string | undefined {
  // The end record points at the directory, which names each entry and where it starts.
  const end = file.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) return undefined;
  const count = file.readUInt16LE(end + 10);
  let at = file.readUInt32LE(end + 16);
  for (let i = 0; i < count; i += 1) {
    const nameLength = file.readUInt16LE(at + 28);
    const name = file.toString("utf8", at + 46, at + 46 + nameLength);
    if (name === "word/document.xml") {
      const method = file.readUInt16LE(at + 10);
      const size = file.readUInt32LE(at + 20);
      const header = file.readUInt32LE(at + 42);
      const start = header + 30 + file.readUInt16LE(header + 26) + file.readUInt16LE(header + 28);
      const data = file.subarray(start, start + size);
      if (method === 0) return data.toString("utf8");
      return inflateRawSync(data, { maxOutputLength: MAX_UNPACKED_BYTES }).toString("utf8");
    }
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return undefined;
}

const ENTITIES: Readonly<Record<string, string>> = {
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&amp;": "&",
};

/** Paragraphs become lines; every other tag goes. */
const plain = (xml: string) =>
  xml
    .replace(/<\/w:p>|<w:br\/>/g, "\n")
    .replace(/<w:tab\/>/g, " ")
    .replace(/<[^<>]*>/g, "")
    .replace(/&(lt|gt|quot|apos|amp);/g, (entity) => ENTITIES[entity]!);

type PdfReply = { readonly text?: string; readonly tooLarge?: boolean };

/** The start of a PDF's text, or "too-large". Rejects when the file cannot be read in time. */
function pdfText(file: Buffer, signal?: AbortSignal): Promise<string | "too-large"> {
  const limit = AbortSignal.timeout(PDF_TIMEOUT_MS);
  const stop = signal ? AbortSignal.any([signal, limit]) : limit;
  return new Promise((resolve, reject) => {
    if (stop.aborted) return reject(new Error("Stopped"));
    const worker = new Worker(new URL("./pdf-worker.mjs", import.meta.url), {
      workerData: { data: new Uint8Array(file), maxPages: MAX_PDF_PAGES, enough: PAGE_TEXT_LIMIT },
      resourceLimits: { maxOldGenerationSizeMb: PDF_HEAP_MB },
    });
    const done = () => {
      stop.removeEventListener("abort", abort);
      void worker.terminate();
    };
    const abort = () => {
      done();
      reject(new Error("Stopped"));
    };
    stop.addEventListener("abort", abort);
    worker.once("message", (reply: PdfReply) => {
      done();
      resolve(reply.tooLarge ? "too-large" : (reply.text ?? ""));
    });
    worker.once("error", (error) => {
      done();
      reject(error);
    });
  });
}

export async function readDocument(file: Buffer, signal?: AbortSignal): Promise<ReadDocument> {
  if (file.length > MAX_FILE_BYTES) return { ok: false, reason: "too-large" };
  const isPdf = file.subarray(0, 5).toString("latin1") === "%PDF-";
  const isZip = file.subarray(0, 4).toString("latin1") === "PK\x03\x04";
  if (!isPdf && !isZip) return { ok: false, reason: "wrong-type" };
  try {
    let text: string;
    if (isPdf) {
      text = await pdfText(file, signal);
      if (text === "too-large") return { ok: false, reason: "too-large" };
    } else {
      const xml = docxXml(file);
      if (xml === undefined) return { ok: false, reason: "wrong-type" };
      text = plain(xml);
    }
    return text.trim() ? { ok: true, text: text.trim() } : { ok: false, reason: "unreadable" };
  } catch (error) {
    // zlib throws a RangeError when the unpacked entry passes the limit.
    return { ok: false, reason: error instanceof RangeError ? "too-large" : "unreadable" };
  }
}
