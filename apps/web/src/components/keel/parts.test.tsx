import { FULL_SCENARIOS, findBannedWording, runFull, type StepVerdict } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, buttonClass } from "./Button";
import { GlassWindow, ShellTabs } from "./Shell";
import { Tally } from "./Tally";
import { VerdictDisc, VerdictMark } from "./VerdictDisc";
import { VERDICT_ORDER, VERDICT_WORD } from "./verdict";

const html = renderToStaticMarkup;
const text = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const list = (n: number, verdict: StepVerdict) => Array<StepVerdict>(n).fill(verdict);

describe("verdict disc", () => {
  it.each(VERDICT_ORDER)(
    "%s: the word sits beside the mark, the mark is hidden from assistive tech",
    (v) => {
      const markup = html(<VerdictDisc verdict={v} />);
      expect(text(markup)).toBe(VERDICT_WORD[v]);
      expect(markup).toContain(`data-verdict="${v}"`);
      expect(html(<VerdictMark verdict={v} />)).toContain('aria-hidden="true"');
    },
  );

  it("draws a different shape for each verdict, so colour is never the only signal", () => {
    const glyphs = VERDICT_ORDER.map(
      (v) => html(<VerdictMark verdict={v} />).match(/<path[^>]*>/)?.[0],
    );
    expect(glyphs.every(Boolean)).toBe(true);
    expect(new Set(glyphs).size).toBe(VERDICT_ORDER.length);
  });

  it("has a small size for tallies", () => {
    expect(html(<VerdictMark verdict="applies" size="sm" />)).toContain("keel-disc--sm");
    expect(html(<VerdictMark verdict="applies" />)).not.toContain("keel-disc--sm");
  });
});

describe("tally", () => {
  it("draws one disc per verdict given: 14 for 14", () => {
    const verdicts = [
      ...list(3, "applies"),
      ...list(2, "cannot-tell"),
      ...list(9, "does-not-apply"),
    ];
    const markup = html(<Tally verdicts={verdicts} />);
    expect(markup.match(/class="keel-disc /g)).toHaveLength(14);
    expect(text(markup)).toContain("3 apply 2 can’t tell yet 9 don’t apply");
    expect(markup).toContain('role="group"');
  });

  it("follows the number of rules it is given, whatever it is", () => {
    for (const s of FULL_SCENARIOS.slice(0, 6)) {
      const verdicts = runFull(s.facts).result.obligations.map((o) => o.verdict);
      expect(html(<Tally verdicts={verdicts} />).match(/class="keel-disc /g), s.id).toHaveLength(
        verdicts.length,
      );
    }
  });
});

describe("buttons", () => {
  it("names the variant and defaults to a plain button that does not submit", () => {
    expect(html(<Button variant="primary">Check this tool</Button>)).toContain("keel-btn--primary");
    const secondary = html(<Button variant="secondary">PDF</Button>);
    expect(secondary).toContain("keel-btn--secondary");
    expect(secondary).toContain('type="button"');
    expect(buttonClass("primary")).toContain("keel-btn");
  });
});

describe("glass window", () => {
  const markup = html(
    <GlassWindow
      rail={{
        label: "Sections",
        items: [
          { id: "home", label: "Home", href: "/", icon: "home" },
          { id: "report", label: "Report", href: "/keel", icon: "doc", current: true },
        ],
      }}
      bar={<b>Assessments</b>}
      tabs={
        <ShellTabs
          label="Report views"
          tabs={[
            { id: "a", label: "Rules", content: "one" },
            { id: "b", label: "To-do", count: 4, content: "two" },
          ]}
          active="a"
          onSelect={() => undefined}
        />
      }
    >
      Body
    </GlassWindow>,
  );

  it("has a labelled rail, a top bar, tabs and the inner panel", () => {
    expect(markup).toContain('aria-label="Sections"');
    expect(markup).toContain("keel-rail");
    expect(markup).toContain("keel-bar");
    expect(markup).toContain("keel-panel");
    expect(markup).toContain('role="tablist"');
  });

  it("marks the current rail item and gives icon links a name", () => {
    expect(markup).toMatch(/<a[^>]*aria-current="page"[^>]*>/);
    expect(markup).toContain('aria-label="Report"');
  });

  it("selects one tab and shows only its panel", () => {
    expect(markup.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(markup).toContain("one");
    expect(markup).not.toContain(">two<");
  });
});

describe("wording", () => {
  it("prints no banned wording from any part", () => {
    const all = html(
      <>
        {VERDICT_ORDER.map((v) => (
          <VerdictDisc key={v} verdict={v} />
        ))}
        <Tally verdicts={[...VERDICT_ORDER]} />
        <Button variant="primary">Check this tool</Button>
      </>,
    );
    expect(findBannedWording(text(all))).toEqual([]);
  });
});
