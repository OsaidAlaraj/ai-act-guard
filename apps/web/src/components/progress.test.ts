import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { stepStates } from "../lib/flow";
import { Progress } from "./Progress";

const sections = stepStates(undefined).map((s) => s.step);
const render = (props: Parameters<typeof Progress>[0]) =>
  renderToStaticMarkup(createElement(Progress, props)).replace(/<!-- -->/g, "");

// F-04, F-39: one total everywhere, and it never moves as questions are answered.
describe.each(sections.map((step, at) => ({ step, at })))("progress at $step", ({ step, at }) => {
  const html = render({ current: step, asked: sections.slice(0, at) });

  it("draws one segment for each section and counts in the same unit", () => {
    expect(html.match(/<i /g)).toHaveLength(sections.length);
    expect(html.replace(/<[^>]+>/g, "")).toContain(`Step ${at + 1} of ${sections.length}`);
  });
});

// F-01: a section nothing was asked in is never called done.
describe("a finished check", () => {
  it("says which sections were not needed", () => {
    const html = render({ current: undefined, asked: ["start"] });
    expect(html.match(/: done</g)).toHaveLength(1);
    expect(html.match(/: not needed</g)).toHaveLength(sections.length - 1);
  });
});
