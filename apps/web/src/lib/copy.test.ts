import { FULL_FACTS as FACTS, FULL_RULES, findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { HEADLINES, REPEATS, answerText } from "./copy";
import { ruleTitle } from "./flow";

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

describe("wording in the answer headlines and rule titles", () => {
  it("uses no banned wording, over every headline and every rule title the engine has", () => {
    const texts = [...Object.values(HEADLINES), ...FULL_RULES.map((rule) => ruleTitle(rule.id))];
    expect(texts.length).toBeGreaterThan(FULL_RULES.length);
    for (const text of texts) expect(findBannedWording(text), text).toEqual([]);
  });
});
