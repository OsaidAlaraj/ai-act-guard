import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../../app/keel.css", import.meta.url), "utf8");

type Rgb = readonly [number, number, number];
interface Colour {
  readonly rgb: Rgb;
  readonly alpha: number;
}

/** `--keel-*` declarations of the first `:root` block, read from the file, not retyped here. */
const declared = new Map(
  [
    ...(css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "").matchAll(/(--keel-[\w-]+)\s*:\s*([^;]+);/g),
  ].map((m) => [m[1]!, m[2]!.trim()] as const),
);

function parse(value: string): Colour | undefined {
  const hex = value.match(/^#([0-9a-f]{6})$/i)?.[1];
  if (hex) {
    const n = parseInt(hex, 16);
    return { rgb: [(n >> 16) & 255, (n >> 8) & 255, n & 255], alpha: 1 };
  }
  const fn = value.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (fn) return { rgb: [+fn[1]!, +fn[2]!, +fn[3]!], alpha: fn[4] === undefined ? 1 : +fn[4] };
  return undefined;
}

const colours = new Map(
  [...declared].flatMap(([k, v]) => {
    const c = parse(v);
    return c ? [[k, c] as const] : [];
  }),
);
const get = (name: string): Colour => {
  const c = colours.get(name);
  if (!c) throw new Error(`no colour token ${name} in keel.css`);
  return c;
};

const over = (top: Colour, below: Rgb): Rgb =>
  top.rgb.map((v, i) => v * top.alpha + below[i]! * (1 - top.alpha)) as unknown as Rgb;
const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]: Rgb) =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
function ratio(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
const WHITE: Rgb = [255, 255, 255];

/** The glass window over each stop of the glow behind it: the busiest surfaces text sits on. */
const glowStops = [...colours.keys()].filter((k) => /^--keel-glow-\d$/.test(k));
const glass = glowStops.map((k) => over(get("--keel-glass"), over(get(k), WHITE)));

/** A pair is text (4.5:1) or a graphic mark (3:1). `fg` is composited over each `on` surface. */
const surfaces: Record<string, Rgb[]> = {
  white: [WHITE],
  tint: [get("--keel-tint").rgb],
  glass,
  "grey disc": [get("--keel-disc-off").rgb],
  highlight: [get("--keel-hl").rgb],
  accent: [get("--keel-accent").rgb],
  ink: [over(get("--keel-ink"), WHITE)],
};
const PAIRS: readonly (readonly [fg: string, on: keyof typeof surfaces, min: number])[] = [
  ["--keel-ink", "white", 4.5],
  ["--keel-ink", "tint", 4.5],
  ["--keel-ink", "glass", 4.5],
  ["--keel-muted", "white", 4.5],
  ["--keel-muted", "tint", 4.5],
  ["--keel-muted", "glass", 4.5],
  ["--keel-muted", "grey disc", 3],
  ["--keel-accent", "white", 4.5],
  ["--keel-accent", "tint", 4.5],
  ["--keel-accent", "glass", 4.5],
  ["--keel-on-accent", "accent", 4.5],
  ["--keel-hl-text", "highlight", 4.5],
  ["--keel-on-ink", "ink", 4.5],
];

/** Colour tokens that sit in no text or mark pair, each with the reason. */
const EXEMPT: Record<string, string> = {
  "--keel-hairline": "a 1px divider; the disc word and the border colour carry the meaning",
  "--keel-glass": "the window surface; its text is checked over each glow stop above",
  "--keel-tint": "a surface; used as `on` above",
  "--keel-disc-off": "a surface; used as `on` above",
  "--keel-hl": "a surface; used as `on` above",
  "--keel-wash": "page wash behind the glass; no text sits on it directly",
  "--keel-glow-1": "backdrop stop; used to build the glass surfaces above",
  "--keel-glow-2": "backdrop stop; used to build the glass surfaces above",
  "--keel-glow-3": "backdrop stop; used to build the glass surfaces above",
  "--keel-glow-4": "backdrop stop; used to build the glass surfaces above",
};

describe("tokens", () => {
  it("are read from keel.css, with the glow in four stops", () => {
    expect(colours.size).toBeGreaterThan(10);
    expect(glowStops).toHaveLength(4);
    expect(get("--keel-accent").rgb).toEqual([184, 72, 31]);
  });

  describe("contrast", () => {
    for (const [fg, on, min] of PAIRS) {
      it(`${fg} on ${on} is at least ${min}:1`, () => {
        for (const surface of surfaces[on]!) {
          expect(ratio(over(get(fg), surface), surface), `${fg} on ${on}`).toBeGreaterThanOrEqual(
            min,
          );
        }
      });
    }

    it("a pair that must fail does fail: the sample's 0.55 muted text on white", () => {
      const sample: Colour = { rgb: [10, 12, 28], alpha: 0.55 };
      expect(ratio(over(sample, WHITE), WHITE)).toBeLessThan(4.5);
    });

    it("leaves no colour token outside a pair or the exemption list", () => {
      const inPairs = new Set(PAIRS.map(([fg]) => fg));
      const loose = [...colours.keys()].filter((k) => !inPairs.has(k) && !(k in EXEMPT));
      expect(loose).toEqual([]);
    });

    it("keeps no exemption for a token that no longer exists", () => {
      expect(Object.keys(EXEMPT).filter((k) => !colours.has(k))).toEqual([]);
    });
  });

  it("buttons are flat: no gradient and no box-shadow in any state", () => {
    const rules = [...css.matchAll(/([^{}]*\.keel-btn[^{}]*)\{([^}]*)\}/g)];
    expect(rules.length).toBeGreaterThanOrEqual(2);
    for (const [, selector, body] of rules) {
      expect(body, selector).not.toMatch(/gradient|box-shadow|text-shadow/);
    }
    expect(css).toMatch(/\.keel-btn--primary\s*\{[^}]*background:\s*var\(--keel-accent\)/);
    expect(css).toMatch(
      /\.keel-btn--secondary\s*\{[^}]*border:\s*1px solid var\(--keel-hairline\)/,
    );
  });
});

describe("type size", () => {
  it("sets no functional text under 12px", () => {
    const sizes = [...css.matchAll(/font(?:-size)?:\s*(?:[\w.]+\s+)*?([\d.]+)px/g)].map(
      (m) => +m[1]!,
    );
    expect(sizes.length).toBeGreaterThan(5);
    expect(sizes.filter((s) => s < 12)).toEqual([]);
  });
});
