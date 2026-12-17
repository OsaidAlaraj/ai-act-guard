import { FULL_FACTS as FACTS } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { HEADLINES, REPEATS, answerText } from "./copy";

const all = FACTS.flatMap((f) => f.options.map((o) => ({ key: `${f.id}.${o.value}`, f, o })));

describe("answer headlines", () => {
  it("covers every long answer the engine offers, and keeps its full text", () => {
    for (const { f, o } of all) {
      const text = answerText(f.id, o);
      expect(text.title.length, `${f.id}.${o.value}`).toBeLessThanOrEqual(40);
      if (text.title !== o.label && !REPEATS.has(`${f.id}.${o.value}`)) {
        expect(text.detail).toBe(o.label);
      }
    }
  });

  it("names no answer the engine does not have", () => {
    const known = new Set(all.map((a) => a.key));
    expect([...Object.keys(HEADLINES), ...REPEATS].filter((key) => !known.has(key))).toEqual([]);
  });
});
