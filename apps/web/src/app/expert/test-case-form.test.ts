import { FULL_FACTS, FULL_RULES, FULL_SCENARIOS, PROVISIONS_2026_11 } from "@aag/engine";
import { describe, expect, it } from "vitest";
import {
  articles,
  caseFromCorrection,
  caseFromFields,
  fieldsFromCase,
  type Correction,
} from "./test-case-form";

describe("articles", () => {
  it("accepts every knowledge-base id as written", () => {
    const ids = PROVISIONS_2026_11.map((p) => p.id);
    expect(articles(ids.join(", "))).toEqual({ ids, unknown: [] });
  });

  it("reads article numbers, and names what it cannot place", () => {
    expect(articles("Article 6(2); art. 26(1) and Art 4, Article 999, my note")).toEqual({
      ids: ["AIA-Art6-2", "AIA-Art26", "AIA-Art4"],
      unknown: ["Article 999", "my note"],
    });
  });
});

describe("caseFromFields", () => {
  const fields = {
    title: " Chatbot ",
    description: "An invented chatbot.",
    document: "Invented manual.",
    [`fact.${FULL_FACTS[0]!.id}`]: "yes",
    [`finding.${FULL_RULES[0]!.id}`]: "applies",
    role: "deployer",
    review: "automatic",
    articles: "AIA-Art4",
    notes: "n",
  };

  it("builds a case, and gives the same fields back", () => {
    const made = caseFromFields(fields, "test-1");
    expect(made).toMatchObject({
      id: "test-1",
      title: "Chatbot",
      documents: ["Invented manual."],
      reference: { role: "deployer", findings: { [FULL_RULES[0]!.id]: "applies" } },
    });
    expect(caseFromFields(fieldsFromCase(made), "test-1")).toEqual(made);
  });

  it("leaves the reference out when the expert gave none", () => {
    expect(caseFromFields({ title: "t", description: "d" }, "test-2")).not.toHaveProperty(
      "reference",
    );
  });

  it("refuses an article it cannot place and a case with nothing to read", () => {
    expect(() => caseFromFields({ ...fields, articles: "Art 999" }, "x")).toThrow(/Art 999/);
    expect(() => caseFromFields({ title: "t" }, "x")).toThrow(/link, a description/);
  });
});

describe("caseFromCorrection", () => {
  const correction: Correction = {
    id: "abcdef1234567890",
    input: JSON.stringify({
      company: "Secret Company",
      tool: "Secret Tool",
      description: "An invented screener.",
      answers: FULL_SCENARIOS[0]!.facts,
    }),
    answers: [
      { part: "expected-role", answer: "Deployer" },
      { part: "escalation", answer: "Lawyer" },
      { part: "articles", answer: "Art. 26, something else" },
      { part: "high-risk", answer: "It is high-risk." },
    ],
  };

  it("turns a correction into a case without the company or tool name", () => {
    const made = caseFromCorrection(correction)!;
    expect(made.reference).toMatchObject({
      role: "deployer",
      review: "lawyer",
      citations: ["AIA-Art26"],
    });
    expect(made.reference?.notes).toContain("It is high-risk.");
    expect(JSON.stringify(made)).not.toContain("Secret");
  });

  it.each([
    ["no correction", { ...correction, answers: [] }],
    ["nothing to read", { ...correction, input: JSON.stringify({ answers: {} }) }],
    ["a broken record", { ...correction, input: "{" }],
  ])("makes nothing from %s", (_name, entry) => {
    expect(caseFromCorrection(entry)).toBeUndefined();
  });
});
