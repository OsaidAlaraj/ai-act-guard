import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseTestCase, type ModelPort } from "../packages/engine/src/index";
import { costUsd, runCase } from "./case-runner";

const folder = new URL("./cases/", import.meta.url);
const cases = readdirSync(folder).map((name) =>
  parseTestCase(JSON.parse(readFileSync(new URL(name, folder), "utf8"))),
);
const chatbot = cases.find((c) => c.id === "shop-chatbot")!;

const noLink = async () => ({ ok: false as const, reason: "unreachable" });

/** A model that reads the same facts from every text it is shown. */
const reading = (...facts: { factId: string; value: string; quote: string }[]): ModelPort => ({
  complete: async () => ({
    json: { facts },
    model: "fake:1",
    usage: { inputTokens: 1_000, outputTokens: 100 },
  }),
});

describe("the invented cases", () => {
  it.each(cases)("$id matches its reference answer when nothing is read", async (entry) => {
    const run = await runCase(reading(), entry, noLink);
    expect(run.reference?.checked.length).toBeGreaterThan(0);
    expect(run.reference?.differences).toEqual([]);
    expect(run.unscripted).toEqual([]);
  });
});

describe("runCase", () => {
  it("records the calls, tokens, cost, questions, verdicts and citations", async () => {
    const run = await runCase(reading(), chatbot, noLink, { input: 1, output: 10 });
    expect(run).toMatchObject({
      case: "shop-chatbot",
      source: "fake:1",
      calls: 3,
      usage: { inputTokens: 3_000, outputTokens: 300 },
      costUsd: 0.006,
      review: "automatic",
      ifAccepted: null,
    });
    expect(run.questionsAsked.length).toBeGreaterThan(5);
    expect(Object.keys(run.answers)).toEqual(run.questionsAsked);
    expect(run.verdicts.find((v) => v.rule === "Art4")?.citations).toContain("AIA-Art4");
  });

  it("marks a wrong suggestion and sends the case to an expert, as the app does", async () => {
    const quote = "It writes a new answer to each customer question";
    const wrong = { factId: "hiringUse", value: "recruitment", quote };
    const run = await runCase(reading(wrong), chatbot, noLink);
    expect(run.wrong).toEqual(["hiringUse"]);
    expect(run.review).not.toBe("automatic");
    expect(run.reference?.differences.join()).toContain("review");
    expect(run.ifAccepted).not.toBeNull();
  });

  it("does not count a suggestion about a question the customer is never asked", async () => {
    const quote = "It writes a new answer to each customer question";
    const other = { factId: "profiling", value: "no", quote };
    const entry = { ...chatbot, facts: { ...chatbot.facts, profiling: "yes" } };
    const run = await runCase(reading(other), entry, noLink);
    expect(run.questionsAsked).not.toContain("profiling");
    expect(run.escalations).toEqual([]);
    expect(run.review).toBe("automatic");
  });

  it("reads a case's documents and link as part of its text", async () => {
    const prompts: string[] = [];
    const model: ModelPort = {
      complete: async (request) => {
        prompts.push(request.prompt);
        return reading().complete(request);
      },
    };
    const entry = { ...chatbot, documents: ["DOCUMENT-TEXT"], link: "https://example.test/" };
    await runCase(model, entry, async () => ({ ok: true, title: "T", text: "PAGE-TEXT" }));
    expect(prompts[0]).toContain("DOCUMENT-TEXT");
    expect(prompts[0]).toContain("PAGE-TEXT");
    await expect(runCase(model, entry, noLink)).rejects.toThrow("unreachable");
  });

  it("gives no cost, not a zero one, for a model without a price", () => {
    expect(costUsd({ inputTokens: 5, outputTokens: 5 }, undefined)).toBeNull();
  });
});
