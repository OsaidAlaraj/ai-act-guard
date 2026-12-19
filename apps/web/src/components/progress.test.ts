import { describe, expect, it } from "vitest";
import { SEGMENTS, filledSegments } from "./Progress";

describe("filledSegments", () => {
  it("is always out of nine, whole segments, never more than the answers so far", () => {
    for (const total of [1, 5, 9, 12, 20]) {
      let last = 0;
      for (let answered = 0; answered <= total; answered++) {
        const filled = filledSegments(answered, total);
        expect(Number.isInteger(filled)).toBe(true);
        expect(filled).toBeGreaterThanOrEqual(last);
        expect(filled).toBeLessThanOrEqual(SEGMENTS);
        expect(filled / SEGMENTS).toBeLessThanOrEqual(answered / total);
        last = filled;
      }
    }
    expect(SEGMENTS).toBe(9);
    expect(filledSegments(3, 0)).toBe(0);
  });
});
