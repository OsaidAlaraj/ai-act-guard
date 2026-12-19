import { describe, expect, it } from "vitest";
import { AVATAR_FILLS, initials, personFill } from "./people";

/** WCAG relative luminance of a #rrggbb colour. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe("people on the expert screens", () => {
  it.each(AVATAR_FILLS)("white initials reach 4.5:1 on %s", (fill) => {
    expect(1.05 / (luminance(fill) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it("gives one person one fill, whatever the case of their address", () => {
    expect(personFill("Lena.K@Example.test")).toBe(personFill(" lena.k@example.test"));
  });

  it("uses every fill for some address, and only these fills", () => {
    const used = new Set(
      Array.from({ length: 60 }, (_, i) => personFill(`expert${i}@example.test`)),
    );
    expect([...used].sort()).toEqual([...AVATAR_FILLS].sort());
  });

  it("writes initials from the name part of an address", () => {
    expect(initials("lena.k@example.test")).toBe("LK");
    expect(initials("expert@example.test")).toBe("EX");
  });
});
