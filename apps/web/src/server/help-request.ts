// What a customer may ask for, and the mail that tells them of a reply.
import { PRODUCT_NAME } from "../lib/brand";
import { tasksOf } from "../components/report/model";
import { restore, view } from "../lib/flow";
import { HELP_OTHER } from "../lib/help";
import { savedReportFrom } from "./saved-report";

export const NOTE_LIMIT = 2_000;

/** The to-dos of the report, as the report prints them, then "Something else". Nothing if it has no result. */
export function documentChoices(saved: string): string[] | undefined {
  const flow = restore(saved);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return undefined;
  return [...new Set(tasksOf(flow, current.result).map((task) => task.title)), HELP_OTHER];
}

export interface HelpRequest {
  reportId: string;
  company: string;
  tool: string;
  documentType: string;
  note: string;
  /** The report's checked answers, kept with the case. */
  input: string;
}

/** The request in a JSON body, or nothing when it is not a request this report could make. */
export function helpRequestFrom(body: string): HelpRequest | undefined {
  let data: { report?: unknown; documentType?: unknown; note?: unknown };
  try {
    data = JSON.parse(body) as typeof data;
  } catch {
    return undefined;
  }
  if (!data || typeof data !== "object") return undefined;
  if (typeof data.report !== "string" || typeof data.documentType !== "string") return undefined;
  const report = savedReportFrom(data.report);
  const choices = documentChoices(data.report);
  if (!report || !choices?.includes(data.documentType)) return undefined;
  const note = typeof data.note === "string" ? data.note.trim() : "";
  if (note.length > NOTE_LIMIT || note.includes("\u0000")) return undefined;
  if (data.documentType === HELP_OTHER && !note) return undefined;
  // A NUL cannot be stored in text: a report carrying one is not a request.
  if ([report.id, report.company, report.tool, report.input].some((v) => v.includes("\u0000"))) {
    return undefined;
  }
  return {
    reportId: report.id,
    company: report.company,
    tool: report.tool,
    documentType: data.documentType,
    note,
    input: report.input,
  };
}

/** The mail for a reply: a link and no words from the case. */
export const helpReplyMail = (to: string, site: string) => ({
  to,
  subject: `New reply to your ${PRODUCT_NAME} help request`,
  text: [
    "There is a new reply to your help request.",
    "",
    `Sign in to read it: ${site}/account`,
    "",
    "For your privacy, this email does not include the reply.",
    "",
    `${PRODUCT_NAME} gives an indicative assessment, not legal advice. A reply to a help request does not make you a client of ${PRODUCT_NAME} or of a lawyer.`,
  ].join("\n"),
});
