// The sample PDF on the front page: the tool's own report for an invented company.
import { buildReport, FULL_SCENARIOS } from "@aag/engine";
import { restore, view } from "../lib/flow";
import { reportInput } from "../lib/report-input";
import { reportPdf } from "./report-pdf";

const COMPANY = "Orchard Support Ltd";
const TOOL = "Orchard Reply (sample)";
const DATE = "2026-12-15";

/** A vendor chatbot at a private deployer: the ordinary case. */
const SCENARIO = FULL_SCENARIOS.find((s) => s.id === "H7")!;

export function sampleSections() {
  const flow = restore(
    JSON.stringify({
      started: true,
      confirmed: true,
      company: COMPANY,
      tool: TOOL,
      link: "",
      answers: SCENARIO.facts,
      order: Object.keys(SCENARIO.facts),
    }),
  );
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") throw new Error("The sample scenario did not reach a result");
  return buildReport(reportInput(flow, current.result, DATE));
}

let held: Promise<Buffer> | undefined;
export const samplePdf = () =>
  (held ??= reportPdf(TOOL, sampleSections()).catch((error: unknown) => {
    held = undefined; // a failed render must not be served for the life of the server
    throw error;
  }));
