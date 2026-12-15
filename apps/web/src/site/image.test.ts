import { describe, expect, it } from "vitest";
import { pictureType } from "./image";

const bytes = (...b: number[]) => Uint8Array.from([...b, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

describe("pictureType", () => {
  it("knows the four picture kinds by their first bytes", () => {
    expect(pictureType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(pictureType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(pictureType(bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61))).toBe("image/gif");
    const webp = bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
    expect(pictureType(webp)).toBe("image/webp");
  });

  it("refuses SVG, HTML, a script and an empty file, whatever they are called", () => {
    const text = (s: string) => new TextEncoder().encode(s);
    expect(
      pictureType(text('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')),
    ).toBeUndefined();
    expect(pictureType(text("<html><script>alert(1)</script>"))).toBeUndefined();
    expect(pictureType(text("GIF"))).toBeUndefined();
    expect(pictureType(new Uint8Array())).toBeUndefined();
    // A RIFF file that is not WebP (a WAVE audio file).
    expect(
      pictureType(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45)),
    ).toBeUndefined();
  });
});
