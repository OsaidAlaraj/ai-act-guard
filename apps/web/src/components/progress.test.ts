import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { stepStates } from "../lib/flow";
import { Rail } from "./CheckFlow";

const sections = stepStates(undefined).map((s) => s.step);
const render = (props: Parameters<typeof Rail>[0]) =>
  renderToStaticMarkup(createElement(Rail, props)).replace(/<!-- -->/g, "");
const text = (html: string) => html.replace(/<[^>]+>/g, "");

// F-04, F-39: one total everywhere, and it never moves as questions are answered.
describe.each(sections.map((step, at) => ({ step, at })))("progress at $step", ({ step, at }) => {
  const html = render({ current: step, asked: sections.slice(0, at) });

  it("lists every section and counts in the same unit", () => {
    expect(html.match(/<li /g)).toHaveLength(sections.length);
    expect(text(html)).toContain(`Section ${at + 1} of ${sections.length}`);
  });
});

// F-01: a section nothing was asked in is never called done.
describe("a finished check", () => {
  it("says which sections were not needed", () => {
    const html = render({ current: undefined, asked: ["start"] });
    expect(html.match(/data-state="done"/g)).toHaveLength(1);
    expect(html.match(/data-state="skipped"/g)).toHaveLength(sections.length - 1);
    expect(html.match(/not needed/g)).toHaveLength(sections.length - 1);
  });
});
