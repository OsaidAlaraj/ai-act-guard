import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (name: string) => readFileSync(new URL(`../../app/${name}`, import.meta.url), "utf8");
const keel = read("keel.css");
const report = read("keel-report.css");

type Rgb = readonly [number, number, number];
const hex = (h: string): Rgb => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const token = (name: string): { rgb: Rgb; alpha: number } => {
  const v = keel.match(new RegExp(`${name}:\\s*([^;]+);`))![1]!.trim();
  if (v.startsWith("#")) return { rgb: hex(v), alpha: 1 };
  const [r, g, b, a] = v.match(/[\d.]+/g)!.map(Number);
  return { rgb: [r!, g!, b!], alpha: a ?? 1 };
};
const over = (c: { rgb: Rgb; alpha: number }, below: Rgb): Rgb =>
  c.rgb.map((v, i) => v * c.alpha + below[i]! * (1 - c.alpha)) as unknown as Rgb;
const lum = ([r, g, b]: Rgb) =>
  [r, g, b]
    .map((c) => c / 255)
    .map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const ratio = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

/** Surfaces the report CSS paints that are literals, not tokens. A new literal fails closed. */
const SURFACES: Record<string, Rgb> = {
  "#fff": [255, 255, 255],
  "#faf9f7": hex("#faf9f7"),
  "#f6f6f9": hex("#f6f6f9"),
  "#f7f7f8": hex("#f7f7f8"),
};

describe("report css contrast", () => {
  it("uses only hex colours it checks below", () => {
    const literals = new Set(report.match(/#[0-9a-f]{3,6}\b/gi)!.map((h) => h.toLowerCase()));
    expect([...literals].filter((h) => !(h in SURFACES))).toEqual([]);
  });

  const text = ["--keel-ink", "--keel-muted", "--keel-accent"] as const;
  for (const [name, surface] of Object.entries(SURFACES)) {
    for (const fg of text) {
      it(`${fg} on ${name} is at least 4.5:1`, () => {
        expect(ratio(over(token(fg), surface), surface)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("quote highlight text, chip text and tooltip text are at least 4.5:1", () => {
    const white: Rgb = [255, 255, 255];
    expect(ratio(token("--keel-hl-text").rgb, token("--keel-hl").rgb)).toBeGreaterThanOrEqual(4.5);
    expect(
      ratio(token("--keel-on-ink").rgb, over(token("--keel-ink"), white)),
    ).toBeGreaterThanOrEqual(4.5);
    expect(ratio(token("--keel-ink").rgb, white)).toBeGreaterThanOrEqual(4.5);
  });

  it("the selected-row border and the dashed divider reach 3:1 against white", () => {
    expect(ratio(token("--keel-accent").rgb, [255, 255, 255])).toBeGreaterThanOrEqual(3);
  });
});
