// What the report is built from, shared by the screen and the PDF route so both say the same.
import {
  buildReport,
  type Block,
  type FullAssessmentResult,
  type ReportInput,
  type ReportSection,
} from "@aag/engine";
import { ruleTitle, type Flow } from "./flow";

export function reportInput(flow: Flow, result: FullAssessmentResult, date: string): ReportInput {
  const { company, tool, link, answers, hints, disagreed, model } = flow;
  return { company, tool, link, answers, hints, disagreed, model, result, date, ruleTitle };
}

/** The letter's question about telling people they talk to an AI, as the engine words it. */
const AI_NOTICE =
  "Does your tool tell people that they are dealing with an AI, at the latest when they first interact with it?";
/** A firm that bought its tool is never asked who talks to it, so both say "if". */
const IF_ASKED =
  "If people talk to your tool directly, does it tell them that they are dealing with an AI, at the latest when they first interact with it?";

function checkVendorNotice(blocks: readonly Block[]): Block[] {
  const tasks = blocks.filter((b) => b.type === "item" && /^\d+\./.test(b.heading)).length;
  return [
    ...blocks.filter((b) => b.type !== "text"),
    {
      type: "item",
      heading: `${tasks + 1}. If the public talks to this tool, check that your vendor tells them it is AI.`,
      lines: [
        "Who: Operations",
        "By when: now",
        "Rough effort: under an hour",
        "Because of: telling people they are talking to AI is the vendor’s duty",
      ],
    },
  ];
}

/** The report's sections for these answers, with the vendor's duty to say it is AI. */
export function reportSections(
  flow: Flow,
  result: FullAssessmentResult,
  date: string,
): ReportSection[] {
  const sections = buildReport(reportInput(flow, result, date));
  const asked = sections.some((s) =>
    s.blocks.some((b) => b.type === "copy" && b.text.includes(AI_NOTICE)),
  );
  if (!asked) return [...sections];
  return sections.map((section) => {
    if (section.id === "next") return { ...section, blocks: checkVendorNotice(section.blocks) };
    if (section.id !== "vendor") return section;
    const blocks = section.blocks.map((b) =>
      b.type === "copy" ? { ...b, text: b.text.replace(AI_NOTICE, IF_ASKED) } : b,
    );
    return { ...section, blocks };
  });
}
