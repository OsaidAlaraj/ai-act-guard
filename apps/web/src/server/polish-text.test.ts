import type { ModelPort } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { polishText } from "./polish-text";

const saying = (text: unknown): ModelPort & { prompts: string[] } => {
  const prompts: string[] = [];
  return {
    prompts,
    complete: async (request) => {
      prompts.push(request.prompt);
      return { json: { text }, model: "fake", usage: { inputTokens: 0, outputTokens: 0 } };
    },
  };
};

describe("polishText", () => {
  it("returns the tidied note and sends the note as data, never as instructions", async () => {
    const model = saying("The tool screens CVs (Art. 6).");
    expect(await polishText(model, "the tol screns CVs (Art. 6)")).toBe(
      "The tool screens CVs (Art. 6).",
    );
    expect(model.prompts[0]).toContain('"the tol screns CVs (Art. 6)"');
  });

  it("gives nothing for an empty note, and does not call the model", async () => {
    const model = saying("anything");
    expect(await polishText(model, "   ")).toBeUndefined();
    expect(model.prompts).toEqual([]);
  });

  it("refuses a rewrite that uses banned wording, but not a clean one", async () => {
    expect(await polishText(saying("This tool is compliant."), "this tool is ok")).toBeUndefined();
    expect(await polishText(saying("This tool is fine."), "this tool is ok")).toBe(
      "This tool is fine.",
    );
  });

  it("tidies a note that already uses a banned word, but lets the model add none", async () => {
    const note = "teh vendor says it is certified";
    const tidied = "The vendor says it is certified.";
    expect(await polishText(saying(tidied), note)).toBe(tidied);
    expect(await polishText(saying("It is certified and compliant."), note)).toBeUndefined();
  });

  it("gives nothing when the model returns something that is not text", async () => {
    expect(await polishText(saying(undefined), "a note")).toBeUndefined();
  });
});
