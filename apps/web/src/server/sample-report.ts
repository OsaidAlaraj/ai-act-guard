// The sample PDF on the front page: the tool's own report for an invented company.
import { view } from "../lib/flow";
import { TOOL, sampleFlow } from "../lib/sample-flow";
import { reportSections } from "../lib/report-input";
import { reportPdf } from "./report-pdf";

const DATE = "2026-12-15";

export function sampleSections() {
  const flow = sampleFlow();
  const current = view({ ...flow, confirmed: true, reading: false });
  if (current.kind !== "result") throw new Error("The sample scenario did not reach a result");
  return reportSections(flow, current.result, DATE);
}

let held: Promise<Buffer> | undefined;
export const samplePdf = () =>
  (held ??= reportPdf(TOOL, sampleSections()).catch((error: unknown) => {
    held = undefined; // a failed render must not be served for the life of the server
    throw error;
  }));
