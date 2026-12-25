// What the report is built from, shared by the screen and the PDF route so both say the same.
import {
  buildReport,
  guideBlock,
  type ChecklistAnswerMap,
  type Block,
  type FullAssessmentResult,
  type ReportInput,
  type ReportSection,
} from "@aag/engine";
import { ruleTitle, type Flow } from "./flow";

export function reportInput(
  flow: Flow,
  result: FullAssessmentResult,
  date: string,
  checklist?: ChecklistAnswerMap,
): ReportInput {
  const { company, tool, link, answers, hints, disagreed, model } = flow;
  return {
    company,
    tool,
    link,
    answers,
    hints,
    disagreed,
    model,
    result,
    date,
    ruleTitle,
    ...(checklist ? { checklist } : {}),
  };
}

/** The letter's question about telling people they talk to an AI, as the engine words it. */
const AI_NOTICE =
  "Does your tool tell people that they are dealing with an AI, at the latest when they first interact with it?";
/** Used when the firm could not say who talks to the tool, so both say "if". */
const IF_ASKED =
  "If people talk to your tool directly, does it tell them that they are dealing with an AI, at the latest when they first interact with it?";

/** Art. 50(1) protects everyone who talks to it, staff included unless it is obvious to them. */
function noticeTask(who: string | undefined): string {
  if (who === "public-direct") {
    return "Check that your vendor tells the people who talk to this tool that it is AI.";
  }
  if (who === "staff-direct" || who === "staff-assist-reviewed") {
    return "Check that your vendor tells your staff it is AI, unless that is obvious to them.";
  }
  return "If people talk to this tool, check that your vendor tells them it is AI.";
}

function checkVendorNotice(blocks: readonly Block[], who: string | undefined): Block[] {
  const task = noticeTask(who);
  const tasks = blocks.filter((b) => b.type === "item" && /^\d+\./.test(b.heading)).length;
  return [
    ...blocks.filter((b) => b.type !== "text"),
    {
      type: "item",
      heading: `${tasks + 1}. ${task}`,
      guideKey: "vendor-notice",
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
  checklist?: ChecklistAnswerMap,
): ReportSection[] {
  const sections = buildReport(reportInput(flow, result, date, checklist));
  const asked = sections.some((s) =>
    s.blocks.some((b) => b.type === "copy" && b.text.includes(AI_NOTICE)),
  );
  if (!asked) return [...sections];
  const who = flow.answers.interaction;
  const known = who !== undefined && who !== "unknown";
  return sections.map((section) => {
    if (section.id === "next") {
      return { ...section, blocks: checkVendorNotice(section.blocks, who) };
    }
    if (section.id === "guidance") {
      // The step added above has its guide too, so no numbered step is left without one.
      const task = noticeTask(who);
      return {
        ...section,
        blocks: [...section.blocks, guideBlock("vendor-notice", result.role, task, task)],
      };
    }
    if (section.id !== "vendor") return section;
    const blocks = section.blocks.map((b) =>
      b.type === "copy" && !known ? { ...b, text: b.text.replace(AI_NOTICE, IF_ASKED) } : b,
    );
    return { ...section, blocks };
  });
}
