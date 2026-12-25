import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";
import { POST } from "./route";

const scenario = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const flow = {
  started: true,
  company: "Northstar Hiring Ltd",
  tool: "CV Screener",
  order: runFull(scenario.facts).questionsAsked,
  answers: scenario.facts,
};
const post = (body: unknown) =>
  POST(
    new Request("http://x/api/report", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
const textOf = async (response: Response) =>
  (
    await extractText(await getDocumentProxy(new Uint8Array(await response.arrayBuffer())))
  ).text.join("\n");

describe("POST /api/report with checklist answers", () => {
  it("prints guidance, templates and the vendor checklist in the PDF", async () => {
    const all = await textOf(await post(flow));
    expect(all).toContain("How to do each step");
    expect(all).toContain("Templates");
    expect(all).toContain("indicative estimate");
  });

  it("shows the customer's answer next to the item, and ignores anything it does not know", async () => {
    const withAnswers = await textOf(
      await post({
        ...flow,
        checklist: { "Art9:1": "partial", "evil:1": "full", "Art9:2": "<b>x</b>" },
      }),
    );
    const without = await textOf(await post(flow));
    expect(withAnswers).not.toContain("<b>");
    expect(withAnswers).not.toContain("evil");
    expect(withAnswers).not.toBe(without);
    // Exactly the one valid answer is printed, in the customer's own words, beside its item.
    const printed = (t: string) =>
      t.replace(/\s+/g, " ").match(/Your answer: (Full|Partial|None) \(/g) ?? [];
    expect(printed(without)).toEqual([]);
    expect(printed(withAnswers)).toEqual(["Your answer: Partial ("]);
    expect(withAnswers.replace(/\s+/g, " ")).toContain("Your answer: Partial (I have seen some)");
  });

  it("still makes the PDF when the checklist field is the wrong kind of thing", async () => {
    for (const checklist of [null, 5, "full", ["full"], { a: { b: 1 } }]) {
      const response = await post({ ...flow, checklist });
      expect(response.status).toBe(200);
    }
  }, 60_000);
});
