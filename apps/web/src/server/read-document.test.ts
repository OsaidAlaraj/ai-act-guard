import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { reportPdf } from "./report-pdf";
import { MAX_FILE_BYTES, readDocument } from "./read-document";

/** A minimal one-entry zip, as Word writes it. */
function zip(name: string, content: string): Buffer {
  const data = deflateRawSync(content);
  const file = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt16LE(file.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20);
  central.writeUInt16LE(file.length, 28);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(30 + file.length + data.length, 16);
  return Buffer.concat([local, file, data, central, file, end]);
}

const docx = (body: string) => zip("word/document.xml", `<w:document>${body}</w:document>`);

describe("readDocument", () => {
  it("reads a Word file's paragraphs", async () => {
    const file = docx("<w:p><w:t>It ranks candidates.</w:t></w:p><w:p><w:t>A &amp; B</w:t></w:p>");
    expect(await readDocument(file)).toEqual({ ok: true, text: "It ranks candidates.\nA & B" });
  });

  it("reads a PDF", async () => {
    const pdf = await reportPdf("CV Screener", []);
    const read = await readDocument(pdf);
    expect(read.ok && read.text).toContain("CV Screener");
  });

  it("refuses a file that unpacks far beyond its size", async () => {
    const bomb = docx(`<w:p>${"a".repeat(20_000_000)}</w:p>`);
    expect(bomb.length).toBeLessThan(MAX_FILE_BYTES);
    expect(await readDocument(bomb)).toEqual({ ok: false, reason: "too-large" });
  });

  it.each([
    ["plain text", Buffer.from("hello"), "wrong-type"],
    ["another kind of zip", zip("notes.txt", "hi"), "wrong-type"],
    ["a broken PDF", Buffer.from("%PDF-1.4 nothing"), "unreadable"],
    ["an empty Word file", docx(""), "unreadable"],
    ["an oversized file", Buffer.alloc(MAX_FILE_BYTES + 1), "too-large"],
  ])("refuses %s", async (_name, file, reason) => {
    expect(await readDocument(file)).toEqual({ ok: false, reason });
  });

  it("does not start a PDF read for a caller who has already given up", async () => {
    const pdf = await reportPdf("CV Screener", []);
    expect(await readDocument(pdf, AbortSignal.abort())).toEqual({
      ok: false,
      reason: "unreadable",
    });
  });
});
