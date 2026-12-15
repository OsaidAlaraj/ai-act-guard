import { describe, expect, it } from "vitest";
import { FULL_RULES } from "./full/rules";
import { FULL_SCENARIOS } from "./full/scenarios";
import { LEGAL_TEST_STEPS } from "./legal-test";
import {
  compareWithReference,
  parseTestCase,
  playCase,
  type FindingVerdict,
  type ReferenceAnswer,
} from "./test-case";

const base = { id: "a", title: "A", description: "An invented tool.", facts: { usesAi: "yes" } };

const referenceFor = (scenario: (typeof FULL_SCENARIOS)[number]): ReferenceAnswer => ({
  author: "test",
  role: scenario.role,
  review: scenario.review,
  findings: Object.fromEntries<FindingVerdict>([
    ...scenario.applies.map((id) => [id, "applies"] as const),
    ...scenario.cannotTell.map((id) => [id, "cannot-tell"] as const),
  ]),
});

describe("parseTestCase", () => {
  it("keeps a full case as written", () => {
    const full = {
      ...base,
      link: "https://example.test/",
      documents: ["Invented manual."],
      reference: {
        author: "expert@example.test",
        role: "provider",
        review: "lawyer",
        citations: ["AIA-Art4"],
        findings: { Art4: "applies" },
        notes: "n",
      },
    };
    expect(parseTestCase(full)).toEqual(full);
    expect(parseTestCase(base)).toEqual(base);
  });

  it.each([
    ["not an object", "x"],
    ["no id", { ...base, id: "" }],
    ["no title", { ...base, title: undefined }],
    ["a blank title", { ...base, title: "  " }],
    ["a link that is not a web address", { ...base, link: "file:///etc/passwd" }],
    ["nothing to read", { ...base, description: "" }],
    ["a long description", { ...base, description: "x".repeat(8_001) }],
    ["too many documents", { ...base, documents: ["a", "b", "c", "d", "e", "f"] }],
    ["a value that is not an option", { ...base, facts: { usesAi: "maybe" } }],
    ["a fact that does not exist", { ...base, facts: { nope: "yes" } }],
    ["a reference with no author", { ...base, reference: {} }],
    ["an unknown role", { ...base, reference: { author: "a", role: "maker" } }],
    ["an unknown review level", { ...base, reference: { author: "a", review: "none" } }],
    ["an unknown citation", { ...base, reference: { author: "a", citations: ["AIA-Art999"] } }],
    ["citations that are not a list", { ...base, reference: { author: "a", citations: "x" } }],
    ["an unknown rule", { ...base, reference: { author: "a", findings: { nope: "applies" } } }],
    ["an unknown verdict", { ...base, reference: { author: "a", findings: { Art4: "yes" } } }],
  ])("refuses %s", (_name, data) => {
    expect(() => parseTestCase(data)).toThrow();
  });
});

describe("playCase and compareWithReference", () => {
  it.each(FULL_SCENARIOS)("finds no difference for scripted customer $id", (scenario) => {
    const played = playCase(scenario.facts);
    expect(played.unscripted).toEqual([]);
    expect(compareWithReference(played.result, referenceFor(scenario)).differences).toEqual([]);
  });

  it("answers a question the script does not cover with I don't know, and says so", () => {
    const played = playCase({});
    expect(played.unscripted).toEqual(played.questionsAsked);
    expect(played.answers.usesAi).toBe("unknown");
  });

  it("names each part that differs", () => {
    const h7 = FULL_SCENARIOS.find((s) => s.id === "H7")!;
    const { result } = playCase(h7.facts);
    const found = compareWithReference(result, {
      author: "test",
      role: "provider",
      review: "lawyer",
      findings: { "2-scope": "applies", "50-1": "applies" },
      citations: ["AIA-Art4", "AIA-Art9"],
    });
    expect(found.checked).toHaveLength(2 + LEGAL_TEST_STEPS.length + 1);
    expect(found.differences).toEqual([
      "role: expected provider, got deployer",
      "review: expected lawyer, got automatic",
      "step transparency: expected 50-1 applies, got nothing",
      "step literacy: expected nothing, got Art4 applies",
      "citations: expected none missing, got missing AIA-Art9",
    ]);
  });

  it("checks nothing the reference leaves out, and every rule belongs to a compared step", () => {
    const { result } = playCase({ usesAi: "yes", euLink: "no" });
    expect(compareWithReference(result, { author: "test" })).toEqual({
      checked: [],
      differences: [],
    });
    expect(FULL_RULES.filter((r) => !LEGAL_TEST_STEPS.includes(r.step))).toEqual([]);
  });
});
