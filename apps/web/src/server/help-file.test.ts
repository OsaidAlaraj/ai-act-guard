import { crc32, deflateRawSync, deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  checkAttachment,
  decodeFileName,
  fileResponse,
  MAX_ATTACHMENT_BYTES,
  MAX_UNPACKED_BYTES,
  readBytesLimited,
} from "./help-file";

/** A zip holding the named entries, stored without compression. */
function zip(entries: Record<string, string | Buffer>, deflate = false): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(entries)) {
    const raw = Buffer.from(text);
    const data = deflate ? deflateRawSync(raw) : raw;
    const method = deflate ? 8 : 0;
    const n = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(crc32(raw), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(n.length, 26);
    const head = Buffer.alloc(46);
    head.writeUInt32LE(0x02014b50, 0);
    head.writeUInt16LE(method, 10);
    head.writeUInt32LE(crc32(raw), 16);
    head.writeUInt32LE(data.length, 20);
    head.writeUInt32LE(raw.length, 24);
    head.writeUInt16LE(n.length, 28);
    head.writeUInt32LE(offset, 42);
    locals.push(local, n, data);
    central.push(head, n);
    offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(entries).length, 8);
  end.writeUInt16LE(Object.keys(entries).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

const a85 = (data: Buffer) => {
  let out = "";
  for (let i = 0; i < data.length; i += 4) {
    const chunk = data.subarray(i, i + 4);
    let value = 0;
    for (let k = 0; k < 4; k += 1) value = value * 256 + (chunk[k] ?? 0);
    if (chunk.length === 4 && value === 0) {
      out += "z";
      continue;
    }
    let group = "";
    for (let k = 0; k < 5; k += 1) {
      group = String.fromCharCode((value % 85) + 33) + group;
      value = Math.floor(value / 85);
    }
    out += group.slice(0, chunk.length + 1);
  }
  return Buffer.from(`${out}~>`);
};

const pdf = (extra = "") =>
  Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog ${extra}>>\nendobj\n%%EOF`);
const docx = (extra: Record<string, string> = {}) =>
  zip({ "[Content_Types].xml": "<Types/>", "word/document.xml": "<w:document/>", ...extra });

const stream = (body: Buffer, dict = "") =>
  Buffer.concat([
    Buffer.from(`<< /Length ${body.length} ${dict}>>\nstream\n`),
    body,
    Buffer.from("\nendstream\n"),
  ]);
const pdfWith = (...parts: Buffer[]) =>
  Buffer.concat([Buffer.from("%PDF-1.5\n"), ...parts, Buffer.from("%%EOF")]);
const reason = (bytes: Buffer, name = "a.pdf") => {
  const out = checkAttachment(bytes, name);
  return out.ok ? "accepted" : out.reason;
};

describe("an attachment", () => {
  it("is a PDF or a Word file, known by its bytes, never by its name", () => {
    expect(checkAttachment(pdf(), "notice.pdf")).toMatchObject({ ok: true, kind: "pdf" });
    expect(checkAttachment(docx(), "notice.docx")).toMatchObject({ ok: true, kind: "docx" });
    expect(checkAttachment(pdf(), "notice.docx")).toMatchObject({ ok: true, name: "notice.pdf" });
  });

  it("refuses everything else, whatever it is called, and never throws on a damaged zip", () => {
    expect(reason(Buffer.from("MZ\x90\x00program"))).toBe("wrong-type");
    expect(reason(Buffer.from("plain text"), "notice.docx")).toBe("wrong-type");
    expect(reason(zip({ "xl/workbook.xml": "<x/>" }), "sheet.docx")).toBe("wrong-type");
    expect(reason(Buffer.alloc(0))).toBe("empty");
    const damaged = docx();
    expect(reason(damaged.subarray(0, damaged.length - 10), "a.docx")).toBe("wrong-type");
    expect(
      reason(Buffer.concat([Buffer.from("PK\x03\x04"), Buffer.alloc(40, 255)]), "a.docx"),
    ).toBe("wrong-type");
  });

  it("refuses a PDF that can run something, however the name is written or hidden", () => {
    for (const marker of [
      "/JavaScript",
      "/JS",
      "/Launch",
      "/EmbeddedFile",
      "/AA",
      "/RichMedia",
      "/XFA",
    ]) {
      expect(reason(pdf(`${marker} (x) `))).toBe("active-content");
    }
    // Letters written as #xx hex escapes mean the same name.
    expect(reason(pdf("/J#61vaScript (x) "))).toBe("active-content");
    // Inside a compressed stream, where a plain search cannot see it.
    const hidden = deflateSync(Buffer.from("<< /S /JavaScript /JS (app.alert(1)) >>"));
    expect(reason(pdfWith(stream(hidden, "/Filter /FlateDecode ")))).toBe("active-content");
  });

  it("refuses an open-action that is an action, and accepts one that only names the page to open at", () => {
    expect(reason(pdf("/OpenAction << /S /URI /URI (http://x.test) >> "))).toBe("active-content");
    expect(reason(pdf("/OpenAction [3 0 R /XYZ null null 0] "))).toBe("accepted");
  });

  it("accepts a PDF that holds a photo, a scan or a font in the usual filters", () => {
    const usual = [
      "DCTDecode",
      "JPXDecode",
      "CCITTFaxDecode",
      "JBIG2Decode",
      "ASCII85Decode",
      "ASCIIHexDecode",
      "RunLengthDecode",
      "LZWDecode",
    ];
    for (const filter of usual) {
      expect(reason(pdfWith(stream(Buffer.alloc(5_000, 9), `/Filter /${filter} `)))).toBe(
        "accepted",
      );
    }
  });

  it("does not refuse a harmless PDF because its binary data happens to spell a marker", () => {
    // Image or font bytes inside a stream are not names in the file.
    const noise = Buffer.concat([
      Buffer.from("/JS /Launch /AA /JavaScript"),
      Buffer.alloc(2_000_000, 7),
    ]);
    expect(reason(pdfWith(stream(noise)))).toBe("accepted");
    const packed = deflateSync(Buffer.from("BT /F1 12 Tf (Hello) Tj ET"));
    expect(reason(pdfWith(stream(packed, "/Filter /FlateDecode ")))).toBe("accepted");
  });

  it("refuses a PDF it cannot look inside rather than trusting it", () => {
    const unknown = pdfWith(stream(Buffer.from("zzzz"), "/Filter /Crypt "));
    expect(reason(unknown)).toBe("active-content");
  });

  it("refuses a Word file with macros, embedded objects or an outside template", () => {
    for (const extra of [
      { "word/vbaProject.bin": "x" },
      { "word/embeddings/oleObject1.bin": "x" },
      { "word/activeX/activeX1.xml": "x" },
      {
        "word/_rels/document.xml.rels":
          '<Relationship Type="x/attachedTemplate" Target="http://x.test/t.dotm" TargetMode="External"/>',
      },
    ]) {
      expect(reason(docx(extra), "a.docx")).toBe("active-content");
    }
    expect(
      reason(
        docx({
          "word/_rels/document.xml.rels":
            '<Relationship Type="x/hyperlink" Target="https://x.test"/>',
        }),
        "a.docx",
      ),
    ).toBe("accepted");
  });

  it("is refused above 4 MiB and accepted at exactly 4 MiB (the host's request limit is 4.5 MB)", () => {
    expect(MAX_ATTACHMENT_BYTES).toBe(4 * 1024 * 1024);
    const at = (size: number) => Buffer.concat([pdf(), Buffer.alloc(size - pdf().length, 32)]);
    expect(reason(at(MAX_ATTACHMENT_BYTES), "big.pdf")).toBe("accepted");
    expect(reason(at(MAX_ATTACHMENT_BYTES + 1), "big.pdf")).toBe("too-large");
  });

  it("keeps only a plain, safe file name that matches the type", () => {
    const name = (n: string) => {
      const out = checkAttachment(pdf(), n);
      return out.ok ? out.name : "refused";
    };
    expect(name("../../etc/passwd.pdf")).toBe("passwd.pdf");
    expect(name("C:\\Users\\a\\plan.pdf")).toBe("plan.pdf");
    expect(name("<img src=x onerror=alert(1)>.pdf")).not.toMatch(/[<>"'=]/);
    expect(name("")).toBe("document.pdf");
    expect(name(`${"a".repeat(200)}.pdf`).length).toBeLessThanOrEqual(80);
    // Line breaks, direction overrides and a second extension.
    expect(name("a\r\nSet-Cookie: x.pdf")).not.toMatch(/[\r\n]/);
    expect(name("evil\u202Efdp.exe")).not.toMatch(/[\u202A-\u202E\u2066-\u2069]/);
    expect(name("a.pdf.exe")).toMatch(/\.pdf$/);
    expect(name("a.pdf.exe")).not.toMatch(/\.exe/);
  });
});

describe("a file built to be larger than it looks, or hidden in the places Word and PDF use", () => {
  it("is refused when it unpacks past one budget for the whole file, in a PDF or a Word file", () => {
    expect(MAX_UNPACKED_BYTES).toBe(32 * 1024 * 1024);
    const zeros = deflateSync(Buffer.alloc(1024 * 1024));
    const many = pdfWith(
      ...Array.from({ length: 40 }, () => stream(zeros, "/Filter /FlateDecode ")),
    );
    expect(many.length).toBeLessThan(MAX_ATTACHMENT_BYTES);
    expect(reason(many)).toBe("unreadable");
    const bomb = zip(
      { "word/document.xml": "<w:document/>", "word/big.xml": "0".repeat(MAX_UNPACKED_BYTES + 1) },
      true,
    );
    expect(bomb.length).toBeLessThan(MAX_ATTACHMENT_BYTES);
    expect(reason(bomb, "a.docx")).toBe("unreadable");
  });

  it("is looked into when compressed: a Word template link in a deflated settings file, an object stream", () => {
    const template =
      '<Relationship Type="x/attachedTemplate" Target="http://x.test/t.dotm" TargetMode="External"/>';
    expect(
      reason(
        zip(
          {
            "[Content_Types].xml": "<Types/>",
            "word/document.xml": "<w:document/>",
            "word/_rels/settings.xml.rels": template,
          },
          true,
        ),
        "a.docx",
      ),
    ).toBe("active-content");
    // An object stream is always opened, even when it names no filter.
    expect(
      reason(
        pdfWith(Buffer.from("<< /Type /ObjStm /N 1 >>\nstream\n<< /S /JavaScript >>\nendstream\n")),
      ),
    ).toBe("active-content");
    expect(reason(pdf("/Encrypt << >> "))).toBe("active-content");
  });
});

describe("a file name sent in a header", () => {
  it("is decoded from percent-encoding, and falls back instead of failing", () => {
    expect(decodeFileName(encodeURIComponent("通知.pdf"))).toBe("通知.pdf");
    expect(decodeFileName("%E0%A4%A")).toBe("");
    expect(decodeFileName(null)).toBe("");
    expect(decodeFileName("a".repeat(5000)).length).toBeLessThanOrEqual(200);
    // A name with such characters still becomes a safe stored name.
    const out = checkAttachment(pdf(), decodeFileName(encodeURIComponent("通知.pdf")));
    expect(out).toMatchObject({ ok: true, name: expect.stringMatching(/\.pdf$/) });
  });
});

describe("reading an upload", () => {
  const request = (bytes: Uint8Array<ArrayBuffer>) =>
    new Request("http://x/api/help", { method: "POST", body: bytes });

  it("returns the bytes exactly, and nothing once the limit is passed", async () => {
    const raw = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0xff, 0xfe, 0x80, 0x00]);
    expect([...(await readBytesLimited(request(raw), 8))!]).toEqual([...raw]);
    expect(await readBytesLimited(request(raw), 7)).toBeUndefined();
  });
});

describe("serving a file", () => {
  it("is always a download, of the type the bytes proved, that cannot run in the page", () => {
    const response = fileResponse({ name: "notice.pdf", kind: "pdf", data: pdf() });
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toMatch(
      /^attachment; filename="notice\.pdf"/,
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe("sandbox");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const word = fileResponse({ name: "n.docx", kind: "docx", data: docx() });
    expect(word.headers.get("content-type")).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
  });

  it("does not fail on a stored name with odd characters", () => {
    expect(() =>
      fileResponse({ name: "a\u202Eb\r\n.pdf", kind: "pdf", data: pdf() }),
    ).not.toThrow();
  });
});

describe("hiding active content from the check, and making the check slow (security review)", () => {
  const action =
    "<< /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj\n";

  it("is not fooled by the word stream inside a comment", () => {
    const hidden = Buffer.from(`%PDF-1.4\n1 0 obj\n%stream\n${action}endstream\n%%EOF`);
    // A stream keyword the check cannot classify is refused, whatever follows it.
    expect(reason(hidden)).not.toBe("accepted");
    const plain = Buffer.from("%PDF-1.4\n1 0 obj\n%stream\n<< /Type /Catalog >>\nendstream\n%%EOF");
    expect(reason(plain)).not.toBe("accepted");
  });

  it("refuses a filter it cannot read, however it is written", () => {
    for (const filter of ["/Filter 9 0 R", "/F#69lter /FlateDecode", "/Filter%x\n/FlateDecode"]) {
      const hidden = Buffer.from(
        `%PDF-1.4\n1 0 obj\n<< ${filter} >>\nstream\nxxxxxxxx\nendstream\nendobj\n%%EOF`,
      );
      expect(checkAttachment(hidden, "a.pdf").ok, filter).toBe(false);
    }
  });

  it("is looked into when the template link uses single quotes", () => {
    const rels =
      "<Relationships><Relationship Type='x/attachedTemplate' Target='http://x.test/t.dotm'/></Relationships>";
    expect(checkAttachment(docx({ "word/_rels/settings.xml.rels": rels }), "a.docx")).toEqual({
      ok: false,
      reason: "active-content",
    });
  });

  it("answers quickly for a PDF full of streams that never end", () => {
    const body = Buffer.from("%PDF-1.4\n" + "stream\n<< >>\n".repeat(20_000));
    const t = Date.now();
    expect(checkAttachment(body, "a.pdf").ok).toBe(false);
    expect(Date.now() - t).toBeLessThan(1_000);
  });

  it("answers quickly for many stream keywords before one far end", () => {
    const body = Buffer.from("%PDF-1.4\n" + "stream\n x \n".repeat(20_000) + "endstream\n");
    const t = Date.now();
    checkAttachment(body, "a.pdf");
    expect(Date.now() - t).toBeLessThan(1_000);
  });
});

describe("harmless files are not refused, and the neighbours that hide something are (adversary pass 3)", () => {
  const noise = (n: number) => {
    const out = Buffer.alloc(n);
    let x = 12345;
    for (let i = 0; i < n; i += 1) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      out[i] = (x >> 16) & 0xff;
    }
    return out;
  };

  it("accepts a compressed photo of random pixels, and an ASCII85 one, however often they spell a marker", () => {
    for (let seed = 0; seed < 8; seed += 1) {
      const pixels = noise(200_000 + seed);
      pixels.write("/JS /Launch /AA /OpenAction << ", 100 + seed);
      const packed = deflateSync(pixels, { level: 0 });
      expect(reason(pdfWith(stream(packed, "/Filter /FlateDecode "))), `flate ${seed}`).toBe(
        "accepted",
      );
      const text = a85(pixels.subarray(0, 50_000));
      expect(reason(pdfWith(stream(text, "/Filter /ASCII85Decode "))), `a85 ${seed}`).toBe(
        "accepted",
      );
    }
  });

  it("still reads an object stream and a content stream, even padded with bytes that are not text", () => {
    const hidden = Buffer.concat([
      Buffer.from("<< /S /JavaScript /JS (x) >>"),
      Buffer.alloc(5_000, 0),
    ]);
    const packed = deflateSync(hidden);
    expect(reason(pdfWith(stream(packed, "/Type /ObjStm /Filter /FlateDecode ")))).toBe(
      "active-content",
    );
    expect(reason(pdfWith(stream(hidden)))).toBe("accepted"); // padded plain data: a blob, not objects
  });

  it("reads a dictionary padded past four thousand bytes", () => {
    const hidden = deflateSync(Buffer.from("<< /S /JavaScript /JS (x) >>"));
    const pad = `/Pad (${"a".repeat(5_000)}) `;
    expect(reason(pdfWith(stream(hidden, `${pad}/Type /ObjStm /Filter /FlateDecode `)))).toBe(
      "active-content",
    );
  });

  it("refuses a dictionary too long to read, instead of looking at part of it", () => {
    const long = Buffer.from(
      `%PDF-1.4\n1 0 obj\n<< /Pad (${"a".repeat(70_000)}) /Type /ObjStm /Filter 9 0 R >>\nstream\nxx\nendstream\nendobj\n%%EOF`,
    );
    expect(reason(long)).not.toBe("accepted");
  });

  it("refuses an open-action that has a comment before it", () => {
    const sneaky = Buffer.from(
      "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /OpenAction %x\n<< /S /URI /URI (http://x.test) >> >>\nendobj\n%%EOF",
    );
    expect(reason(sneaky)).toBe("active-content");
  });

  it("refuses a Word macro whatever its part is called, by the relation or the content type", () => {
    const rel =
      '<Relationships><Relationship Type="http://x/relationships/vbaProject" Target="x.bin"/></Relationships>';
    expect(
      reason(docx({ "word/x.bin": "abc", "word/_rels/document.xml.rels": rel }), "a.docx"),
    ).toBe("active-content");
    const types =
      '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.ms-word.document.macroEnabled.main+xml"/></Types>';
    expect(reason(docx({ "[Content_Types].xml": types }), "a.docx")).toBe("active-content");
  });

  it("refuses a Word file whose many entries share one body, or share a name, or hide in UTF-16", () => {
    const rels = "<Relationships/>";
    expect(
      reason(docx({ "a/_rels/1.rels": rels, "a/_rels/1.rels ": rels, "word/b": "x" }), "a.docx"),
    ).toBe("accepted"); // control: distinct names and bodies
    const wide = Buffer.from("<Relationship Type='attachedTemplate'/>", "utf16le");
    expect(
      reason(
        zip({
          "[Content_Types].xml": "<Types/>",
          "word/document.xml": "<w:document/>",
          "word/_rels/settings.xml.rels": wide,
        }),
        "a.docx",
      ),
    ).toBe("unreadable");
  });
});

describe("what a second security review got through (third round)", () => {
  const script = Buffer.from("<< /S /JavaScript /JS (x) >>");
  const objstm = (dict: string, body: Buffer, keyword = "stream\n", before = "") =>
    Buffer.from(`%PDF-1.5\n1 0 obj\n<< ${dict} >>${before}\n${keyword}`).length >= 0
      ? Buffer.concat([
          Buffer.from(`%PDF-1.5\n1 0 obj\n<< ${dict} >>${before}\n${keyword}`),
          body,
          Buffer.from("\nendstream\nendobj\n%%EOF"),
        ])
      : body;

  it("refuses an object stream in any encoding it cannot read, and a predictor", () => {
    const packed = deflateSync(script);
    expect(reason(objstm("/Type /ObjStm /Filter /ASCIIHexDecode", script))).toBe("active-content");
    expect(
      reason(objstm("/Type /ObjStm /Filter /FlateDecode /DecodeParms << /Predictor 11 >>", packed)),
    ).toBe("active-content");
    // The neighbour: the plain Flate one is read, and refused for what it holds.
    expect(reason(objstm("/Type /ObjStm /Filter /FlateDecode", packed))).toBe("active-content");
    const harmless = deflateSync(Buffer.from("<< /A 1 >>"));
    expect(reason(objstm("/Type /ObjStm /Filter /FlateDecode", harmless))).toBe("accepted");
  });

  it("is not fooled by text in the dictionary that looks like the end of an object, or a comment", () => {
    const packed = deflateSync(script);
    for (const dict of [
      "/Type /ObjStm /Filter /ASCIIHexDecode /X (obj)",
      "/Type /ObjStm /Filter /ASCIIHexDecode /X (endobj)",
      "/Type /ObjStm /Filter /ASCIIHexDecode /X (100%)",
    ]) {
      expect(reason(objstm(dict, packed)), dict).not.toBe("accepted");
    }
    expect(reason(objstm("/Type /ObjStm", packed, "stream\n", " %c"))).not.toBe("accepted");
    expect(reason(objstm("/Type /ObjStm /Filter /FlateDecode", packed, "stream\r"))).toBe(
      "active-content",
    ); // a lone CR still starts the stream
    // Blank space before the keyword is ordinary, and the stream is read.
    expect(
      reason(objstm("/Type /ObjStm /Filter /FlateDecode", packed, "stream\n", " ".repeat(10))),
    ).toBe("active-content");
  });

  it("answers quickly to look-alike runs built to make a pattern slow", () => {
    const slow = [
      "%PDF-1.4\n" + "/OpenAction%".repeat(200_000),
      "%PDF-1.4\n" + "#41".repeat(40_000) + ">>stream\nendstream\n".repeat(30_000),
    ];
    for (const text of slow) {
      const t = Date.now();
      checkAttachment(Buffer.from(text), "a.pdf");
      expect(Date.now() - t).toBeLessThan(1_000);
    }
  });

  it("reads a Word relation written with character references, and a part name in capitals", () => {
    const rel = (type: string) =>
      `<Relationships><Relationship Type="x/${type}" Target="t"/></Relationships>`;
    expect(
      reason(docx({ "word/_rels/settings.xml.rels": rel("attached&#84;emplate") }), "a.docx"),
    ).toBe("active-content");
    expect(
      reason(docx({ "word/_rels/settings.xml.RELS": rel("attachedTemplate") }), "a.docx"),
    ).toBe("active-content");
    expect(reason(docx({ "word/_rels/settings.xml.rels": rel("hyperlink") }), "a.docx")).toBe(
      "accepted",
    );
    const types =
      '<Types><Override ContentType="application/vnd.ms-word.document.macro&#69;nabled.main+xml"/></Types>';
    expect(reason(docx({ "[Content_Types].xml": types }), "a.docx")).toBe("active-content");
  });
});

describe("ordinary files from ordinary tools are not refused (third correctness review)", () => {
  it("reads ASCII85 then Flate, as a common generator writes it, and refuses what it holds", () => {
    const fine = a85(deflateSync(Buffer.from("BT /F1 12 Tf (Hello) Tj ET")));
    expect(reason(pdfWith(stream(fine, "/Filter [/ASCII85Decode /FlateDecode] ")))).toBe(
      "accepted",
    );
    const bad = a85(deflateSync(Buffer.from("<< /S /JavaScript /JS (x) >>")));
    expect(reason(pdfWith(stream(bad, "/Filter [/ASCII85Decode /FlateDecode] ")))).toBe(
      "active-content",
    );
    const hex = Buffer.from(deflateSync(Buffer.from("<< /S /Launch >>")).toString("hex") + ">");
    expect(reason(pdfWith(stream(hex, "/Filter [/ASCIIHexDecode /FlateDecode] ")))).toBe(
      "active-content",
    );
    // Damaged encodings are refused as unreadable, not trusted.
    expect(reason(pdfWith(stream(Buffer.from("{{{"), "/Filter /ASCII85Decode ")))).toBe(
      "unreadable",
    );
  });

  it("is not stopped by a signature's filter name, a CR-only file with a percent sign, or an empty stream", () => {
    const signed = pdfWith(
      Buffer.from("<< /Type /Sig /Filter /Adobe.PPKLite /SubFilter /adbe.pkcs7.detached >>\n"),
      stream(deflateSync(Buffer.from("BT ET")), "/Filter /FlateDecode "),
    );
    expect(reason(signed)).toBe("accepted");
    const cr = Buffer.from(
      "%PDF-1.4\r1 0 obj\r<< /A (a%20b) >>\rendobj\r2 0 obj\r<< /Length 0 >>\rstream\r\rendstream\rendobj\r%%EOF",
    );
    expect(reason(cr)).toBe("accepted");
    expect(reason(pdfWith(stream(Buffer.alloc(0), "/Filter /FlateDecode ")))).toBe("accepted");
  });

  it("accepts an open-action that only goes to a place in the document, and refuses one that does more", () => {
    const catalog = (open: string, extra = "") =>
      Buffer.from(
        `%PDF-1.4\n1 0 obj\n<< /Type /Catalog /OpenAction ${open} >>\nendobj\n${extra}%%EOF`,
      );
    expect(reason(catalog("<< /S /GoTo /D [3 0 R /Fit] >>"))).toBe("accepted");
    expect(reason(catalog("7 0 R", "7 0 obj\n[3 0 R /Fit]\nendobj\n"))).toBe("accepted");
    expect(reason(catalog("7 0 R", "7 0 obj\n<< /S /GoTo /D [3 0 R /Fit] >>\nendobj\n"))).toBe(
      "accepted",
    );
    expect(reason(catalog("<< /S /GoTo /D [3 0 R /Fit] /Next << /S /Launch >> >>"))).toBe(
      "active-content",
    );
    expect(reason(catalog("7 0 R", "7 0 obj\n<< /S /URI /URI (http://x.test) >>\nendobj\n"))).toBe(
      "active-content",
    );
    expect(reason(catalog("9 0 R"))).toBe("active-content"); // points at nothing we can see
  });
});

describe("small files that cost a lot of time, and a Word package elsewhere (adversary round 4)", () => {
  const timed = (bytes: Buffer, name = "a.pdf") => {
    const t = Date.now();
    const out = checkAttachment(bytes, name);
    return { out, ms: Date.now() - t };
  };

  it("refuses a pile of open-actions, filter entries or relations instead of working through them", () => {
    const piles = [
      Buffer.from("%PDF-1.4\n" + "/OpenAction 7 0 R ".repeat(50_000) + "7 0 obj [ ] endobj"),
      deflateSync(Buffer.from("/OpenAction 7 0 R ".repeat(50_000) + "7 0 obj [ ]")),
      Buffer.from(`%PDF-1.4\n<< ${"/Filter/Fl ".repeat(60_000)}>>\nstream\nx\nendstream\n`),
    ];
    for (const [i, bytes] of piles.entries()) {
      const { out, ms } = timed(i === 1 ? pdfWith(stream(bytes, "/Filter /FlateDecode ")) : bytes);
      expect(out.ok, String(i)).toBe(false);
      expect(ms, String(i)).toBeLessThan(1_000);
    }
    const parts: Record<string, string> = {};
    for (let i = 0; i < 300; i += 1) parts[`word/_rels/r${i}.xml.rels`] = "<Relationships/>";
    const { out, ms } = timed(docx(parts), "a.docx");
    expect(out).toEqual({ ok: false, reason: "unreadable" });
    expect(ms).toBeLessThan(1_000);
    // The neighbour: a few relations are what a document has.
    expect(reason(docx({ "word/_rels/r0.xml.rels": "<Relationships/>" }), "a.docx")).toBe(
      "accepted",
    );
  });

  it("refuses an embedded package kept in an ordinary folder", () => {
    const rel = (type: string) =>
      `<Relationships><Relationship Type="http://x/relationships/${type}" Target="media/a.xlsx"/></Relationships>`;
    expect(
      reason(
        docx({ "word/media/a.xlsx": "x", "word/_rels/document.xml.rels": rel("package") }),
        "a.docx",
      ),
    ).toBe("active-content");
    expect(
      reason(
        docx({ "word/media/a.png": "x", "word/_rels/document.xml.rels": rel("image") }),
        "a.docx",
      ),
    ).toBe("accepted");
  });
});
