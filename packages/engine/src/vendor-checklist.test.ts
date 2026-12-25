import { describe, expect, it } from "vitest";
import { FULL_RULES, type FullRuleId } from "./full/rules";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { findBannedWording } from "./legal-test";
import * as checklist from "./vendor-checklist";
import {
  ANSWER_MEANING,
  ANSWER_NOTE,
  CHECKLIST,
  CHECKLIST_ANSWERS,
  checklistGaps,
  checklistItems,
  createInMemoryChecklistStore,
  parseChecklistAnswers,
} from "./vendor-checklist";

const IDS = FULL_RULES.map((r) => r.id);
const KNOWN = new Set(PROVISIONS_2026_11.map((p) => p.id));
/** Wording that reads as a finding of compliance, which the banned-word list alone does not catch. */
const OVERCLAIM =
  /\bcompl(y|ies|iance)\b|conformity|certif|guarantee|\bready\b|(meets?|satisf\w+|fulfils?) (the|all|your|article)/i;

describe("the vendor checklist is derived from the rules", () => {
  it("has items or a reasoned exclusion for every rule, and nothing else", () => {
    expect(Object.keys(CHECKLIST).sort()).toEqual([...IDS].sort());
    expect(checklistGaps(IDS, CHECKLIST)).toEqual({ missing: [], stale: [], unreasoned: [] });
  });

  it("fails closed on a rename and on an exclusion with no reason", () => {
    const renamed = IDS.map((id) => (id === "Art12" ? ("Art12-renamed" as FullRuleId) : id));
    expect(checklistGaps(renamed, CHECKLIST)).toMatchObject({
      missing: ["Art12-renamed"],
      stale: ["Art12"],
    });
    expect(checklistGaps(IDS, { ...CHECKLIST, Art4: { none: " " } }).unreasoned).toEqual(["Art4"]);
  });

  it("covers the duties a deployer relies on its vendor for", () => {
    for (const id of [
      "Art9",
      "Art10",
      "Art11",
      "Art12",
      "Art13",
      "Art14",
      "Art15",
      "50-1",
      "50-2",
      "Art73",
    ] as const)
      expect(checklistItems(id).length, id).toBeGreaterThanOrEqual(2);
  });

  it("gives each item a stable id, a question, and a provision that resolves, with no banned wording", () => {
    for (const id of IDS)
      checklistItems(id).forEach((item, i) => {
        expect(item.id).toBe(`${id}:${i + 1}`);
        // Asked as "can the vendor show you", never "does it meet": the answer is what the customer has seen.
        expect(item.text).toMatch(/(^Can the vendor show you|, can it show you).*\?$/);
        expect(KNOWN.has(item.source), `${id}: ${item.source}`).toBe(true);
        // "Resolves" is not "supports": the item cites a provision the rule itself rests on.
        expect(
          FULL_RULES.find((r) => r.id === id)!.provisionIds,
          `${id}: ${item.source}`,
        ).toContain(item.source);
        expect(item.text).not.toMatch(OVERCLAIM);
        expect(findBannedWording(item.text)).toEqual([]);
        expect(item.text).not.toMatch(/%|\bscore|[€$£]/i);
      });
  });
});

describe("what each answer means", () => {
  it("is what the customer has seen, said once, and never a finding", () => {
    expect(ANSWER_MEANING).toEqual({
      full: "I have seen documents that cover this",
      partial: "I have seen some",
      none: "I have seen nothing",
    });
    expect(ANSWER_NOTE).toMatch(/your own answers.*not checked.*change no verdict/i);
    expect(findBannedWording(Object.values(ANSWER_MEANING).join(" ") + ANSWER_NOTE)).toEqual([]);
    expect(Object.values(ANSWER_MEANING).join(" ")).not.toMatch(OVERCLAIM);
  });

  it("the overclaim check itself fires on the sentences it exists for (positive control)", () => {
    for (const bad of [
      "ensures compliance",
      "complies with the AI Act",
      "meets the requirements of Article 14",
      "AI Act ready",
      "certification",
      "guarantees",
      "EU declaration of conformity",
    ])
      expect(bad, bad).toMatch(OVERCLAIM);
    expect("Can the vendor show you its risk management system?").not.toMatch(OVERCLAIM);
  });
});

describe("answers are the customer's own, three values, no total", () => {
  it("offers Full, Partial and None", () => {
    expect([...CHECKLIST_ANSWERS]).toEqual(["full", "partial", "none"]);
  });

  it("keeps known items with a known answer and drops the rest", () => {
    const first = checklistItems("Art9")[0]!.id;
    expect(
      parseChecklistAnswers({
        [first]: "partial",
        "Art9:99": "full",
        "nope:1": "full",
        [checklistItems("Art10")[0]!.id]: "yes",
      }),
    ).toEqual({ [first]: "partial" });
    // JSON.parse makes a real own "__proto__" key, which an object literal cannot.
    expect(parseChecklistAnswers(JSON.parse(`{"__proto__":"full","${first}":"none"}`))).toEqual({
      [first]: "none",
    });
    for (const bad of [null, undefined, 3, "full", ["full"]])
      expect(parseChecklistAnswers(bad)).toEqual({});
  });

  it("exports nothing that adds answers up or scores them", () => {
    for (const name of Object.keys(checklist))
      expect(name, name).not.toMatch(/score|total|percent|sum|ratio|rate|readiness|count/i);
  });
});

describe("the checklist store port (contract)", () => {
  it("returns nothing before anything is saved, and what was saved after", async () => {
    const store = createInMemoryChecklistStore();
    expect(await store.load("report-1")).toEqual({});
    await store.save("report-1", { "Art9:1": "full" });
    expect(await store.load("report-1")).toEqual({ "Art9:1": "full" });
  });

  it("keeps reports apart, and a second save replaces the first", async () => {
    const store = createInMemoryChecklistStore();
    await store.save("a", { "Art9:1": "full" });
    await store.save("b", { "Art9:1": "none" });
    await store.save("a", { "Art9:2": "partial" });
    expect(await store.load("a")).toEqual({ "Art9:2": "partial" });
    expect(await store.load("b")).toEqual({ "Art9:1": "none" });
  });

  it("does not let a caller change what is stored", async () => {
    const store = createInMemoryChecklistStore();
    const answers: Record<string, "full"> = { "Art9:1": "full" };
    await store.save("a", answers);
    answers["Art9:2"] = "full";
    expect(await store.load("a")).toEqual({ "Art9:1": "full" });
  });
});
