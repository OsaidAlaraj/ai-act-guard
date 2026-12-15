// What the report is built from, shared by the screen and the PDF route so both say the same.
import type { FullAssessmentResult, ReportInput } from "@aag/engine";
import { ruleTitle, type Flow } from "./flow";

export function reportInput(flow: Flow, result: FullAssessmentResult, date: string): ReportInput {
  const { company, tool, link, answers, hints, disagreed, model } = flow;
  return { company, tool, link, answers, hints, disagreed, model, result, date, ruleTitle };
}
