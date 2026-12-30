import { exportName } from "../../../lib/file-name";
import { parseChecklistAnswers } from "@aag/engine";
import { restore, view } from "../../../lib/flow";
import { reportSections } from "../../../lib/report-input";
import { callerKey, createLimiter, REPORTS_PER_VISITOR } from "../../../server/limit";
import { readLimited } from "../../../server/read-page";
import { reportPdf } from "../../../server/report-pdf";

const MAX_BODY = 40_000;
const allow = createLimiter(REPORTS_PER_VISITOR, 600_000);

/** The checklist answers the page sent along: only known items and known answers are kept. */
function checklistOf(body: string) {
  try {
    const sent: unknown = JSON.parse(body);
    const field =
      typeof sent === "object" && sent !== null
        ? (sent as { checklist?: unknown }).checklist
        : undefined;
    return parseChecklistAnswers(field);
  } catch {
    return {};
  }
}

/** Makes the PDF from the answers alone: the verdicts are worked out again here, never taken in. */
export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  const json = request.headers.get("content-type")?.startsWith("application/json");
  if ((site && site !== "same-origin") || !json) return new Response(null, { status: 403 });
  if (!allow(callerKey(request))) return new Response(null, { status: 429 });
  const body = await readLimited(request, MAX_BODY);
  if (body === undefined) return new Response(null, { status: 413 });
  const flow = restore(body);
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") return new Response(null, { status: 400 });
  const date = new Date().toISOString().slice(0, 10);
  const sections = reportSections(flow, current.result, date, checklistOf(body));
  const pdf = await reportPdf(flow.tool, sections);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${exportName(flow.tool, "report", "pdf")}"`,
    },
  });
}
