// What the reader of a report gets, on screen and on paper alike: the engine's sections with
// dates and the model written in words, and without the parts that only inflate it.
import type { Block, ReportSection } from "@aag/engine";
import { ruleTitle } from "./flow";

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const longDate = (text: string) =>
  text.replace(/\d{4}-\d{2}-\d{2}/g, (iso) => day.format(new Date(`${iso}T00:00:00Z`)));

/** Only lines the report wrote itself: a date inside a quote or an address stays as it was. */
const DATED = /^(By when:|Applies from)/;

const words = (line: string) => {
  if (DATED.test(line)) return longDate(line);
  return line.replace(/^Model used: gemini[\w.:/-]*,/, "Model used: Google Gemini,");
};

/** The finding that the Act reaches the tool is said as a sentence, never counted as a rule. */
export const SCOPE_TITLE = ruleTitle("2-scope");

const verdictTitle = (heading: string) => heading.slice(heading.indexOf(": ") + 2);

export function readable(sections: readonly ReportSection[]): ReportSection[] {
  const verdicts = sections.find((s) => s.id === "verdicts")?.blocks ?? [];
  /** Titles of the rules that apply or are open. */
  const live = new Set(
    verdicts.flatMap((b) =>
      b.type === "item" && !b.heading.startsWith("Does not apply:")
        ? [verdictTitle(b.heading)]
        : [],
    ),
  );

  const block = (id: string, b: Block): Block[] => {
    // Guides, templates and checklists are the engine's words, kept as they are.
    if (
      b.type === "copy" ||
      b.type === "guide" ||
      b.type === "template" ||
      b.type === "checklist"
    ) {
      return [b];
    }
    if (b.type === "text") {
      // The version the sources come from is for the record, not for the reader.
      return b.text.startsWith("Legal content version") ? [] : [{ ...b, text: words(b.text) }];
    }
    if (id === "rules" && b.heading === SCOPE_TITLE) return [];
    let lines = b.lines;
    if (id === "verdicts") {
      if (verdictTitle(b.heading) === SCOPE_TITLE) return [];
      // How sure we are matters for what applies or is open, not for what does not.
      if (b.heading.startsWith("Does not apply:")) {
        lines = lines.map((l) => l.replace(/ \(Confidence: \w+\.\)$/, ""));
      }
    }
    if (id === "changes") {
      // Each line reads "Applies: Title; Title."; only rules in play now are kept.
      lines = lines.flatMap((line) => {
        const cut = line.indexOf(": ");
        const titles = line
          .slice(cut + 2, -1)
          .split("; ")
          .filter((t) => t !== SCOPE_TITLE && live.has(t));
        return titles.length ? [`${line.slice(0, cut)}: ${titles.join("; ")}.`] : [];
      });
      if (!lines.length) return [];
    }
    const heading = id === "timeline" ? longDate(b.heading) : b.heading;
    return [{ ...b, heading, lines: lines.map(words) }];
  };

  return sections.map((section) => {
    const blocks = section.blocks.flatMap((b) => block(section.id, b));
    return {
      ...section,
      blocks: blocks.length ? blocks : [{ type: "text", text: "Nothing to list here." }],
    };
  });
}
