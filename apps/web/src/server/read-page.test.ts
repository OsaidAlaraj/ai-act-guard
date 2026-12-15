import { BANNED_WORDING, type ModelPort } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { callCap, createCallBudget, readLimited, readPage } from "./read-page";

const TEXT = "Northstar Reply is an AI assistant that writes new answers.";

const saying = (quote: string): ModelPort => ({
  async complete() {
    const facts = [{ factId: "usesAi", value: "yes", quote }];
    return { json: { facts }, model: "fake", usage: { inputTokens: 0, outputTokens: 0 } };
  },
});
const model = saying("an AI assistant");
const fetch = async () => ({ ok: true, title: "T", text: TEXT }) as const;

describe("readPage", () => {
  it("reads a description without fetching anything", async () => {
    const noFetch = () => Promise.reject(new Error("must not fetch"));
    const result = await readPage({ description: TEXT }, { model, fetch: noFetch });
    expect(result).toMatchObject({ status: "ok", hints: [{ factId: "usesAi", value: "yes" }] });
  });

  it("says why a page could not be read", async () => {
    const refused = async () => ({ ok: false, reason: "blocked" }) as const;
    const result = await readPage({ url: "http://10.0.0.1/" }, { model, fetch: refused });
    expect(result).toEqual({ status: "unreadable", reason: "blocked" });
  });

  it("says so when no model is set up", async () => {
    expect(await readPage({ description: TEXT }, { fetch })).toEqual({ status: "unavailable" });
  });

  it("reports a failing model instead of guessing", async () => {
    const broken: ModelPort = { complete: () => Promise.reject(new Error("down")) };
    const result = await readPage({ description: TEXT }, { model: broken, fetch });
    expect(result).toEqual({ status: "failed" });
  });

  it("never shows a page quote with banned wording", async () => {
    for (const term of BANNED_WORDING) {
      const quote = `our assistant is ${term} and ready`;
      const result = await readPage({ description: quote }, { model: saying(quote), fetch });
      expect(result, term).toMatchObject({ status: "ok", hints: [] });
    }
  });

  it("stops at the call cap, and lets a run under it pass", async () => {
    const budget = createCallBudget(model, 3);
    const first = await readPage({ description: TEXT }, { model: budget, fetch });
    expect(first.status).toBe("ok");
    const second = await readPage({ description: TEXT }, { model: budget, fetch });
    expect(second).toEqual({ status: "capped" });
  });
});

describe("limits", () => {
  it.each(["sixty", "-1", "1.5", ""])("allows no calls for the cap setting %j", (setting) => {
    expect(callCap(setting)).toBe(0);
  });

  it("takes a whole number, and a default when unset", () => {
    expect(callCap("5")).toBe(5);
    expect(callCap(undefined)).toBeGreaterThan(0);
  });

  it("stops reading a body at the limit, and reads one under it", async () => {
    const post = (body: string) => new Request("http://x/", { method: "POST", body });
    expect(await readLimited(post("abc"), 3)).toBe("abc");
    expect(await readLimited(post("abcd"), 3)).toBeUndefined();
  });
});
