import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./bl-base.css", import.meta.url), "utf8");
const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "";
/** Every colour token declared as a hex, read from the file and not retyped here. */
const tokens = new Map(
  [...root.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-f]{6}|#[0-9a-f]{3})\s*;/gi)].map(
    (m) => [m[1]!, m[2]!] as const,
  ),
);

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const h = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex;
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const lum = ([r, g, b]: Rgb) =>
  [r, g, b]
    .map((c) => c / 255)
    .map((s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i]!, 0);
const ratio = (a: string, b: string) => {
  const [hi, lo] = [lum(rgb(tokens.get(a)!)), lum(rgb(tokens.get(b)!))].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
};

/** Words must reach 4.5:1 (WCAG 2.2 AA); the edge of a control or field, 3:1. */
const TEXT_ON_LIGHT = ["--ink", "--soft", "--wrong"];
const LIGHT = ["--white", "--tint", "--tint-2", "--fill"];
const TEXT_ON_DARK = ["--night-text", "--night-soft"];
const DARK = ["--night", "--night-2"];

describe("Brightline colour tokens", () => {
  it("reads the tokens it checks from the stylesheet", () => {
    for (const name of [...TEXT_ON_LIGHT, ...LIGHT, ...TEXT_ON_DARK, ...DARK, "--edge"]) {
      expect(tokens.has(name), name).toBe(true);
    }
  });
  it.each(TEXT_ON_LIGHT.flatMap((t) => LIGHT.map((s) => [t, s] as const)))(
    "%s on %s is at least 4.5:1",
    (text, surface) => expect(ratio(text, surface)).toBeGreaterThanOrEqual(4.5),
  );
  it.each(TEXT_ON_DARK.flatMap((t) => DARK.map((s) => [t, s] as const)))(
    "%s on %s is at least 4.5:1",
    (text, surface) => expect(ratio(text, surface)).toBeGreaterThanOrEqual(4.5),
  );
  it("a control's edge is at least 3:1 on white", () => {
    expect(ratio("--edge", "--white")).toBeGreaterThanOrEqual(3);
  });
});
