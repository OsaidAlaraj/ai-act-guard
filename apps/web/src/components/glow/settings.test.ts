import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { grainSettings } from "./settings";

describe("glow settings", () => {
  it("a still glow asks for nothing that keeps drawing", () => {
    const still = grainSettings(false);
    expect(still).toMatchObject({
      speed: 0,
      grainAnimated: false,
      interactive: false,
      clickSwirl: false,
      intro: false,
    });
  });

  it.each([true, false])("draws at one device pixel per CSS pixel (live: %s)", (live) => {
    expect(grainSettings(live).dpr).toBe(1);
  });
});

describe("white text on the glow", () => {
  const css = readFileSync(new URL("./glow.css", import.meta.url), "utf8");
  const scrim = Number(css.match(/rgba\(0, 0, 0, ([\d.]+)\)/)?.[1]);
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };

  it.each(grainSettings(true).colors ?? [])("is at least 4.5:1 over %s", (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) =>
      channel(parseInt(hex.slice(i, i + 2), 16) * (1 - scrim)),
    ) as [number, number, number];
    expect(1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
