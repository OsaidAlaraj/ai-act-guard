// The sample PDF on the front page: the tool's own report for an invented company.
import { FULL_SCENARIOS } from "@aag/engine";
import { restore, view } from "../lib/flow";
import { reportSections } from "../lib/report-input";
import { reportPdf } from "./report-pdf";

const COMPANY = "Orchard Support Ltd";
const TOOL = "Orchard Reply (sample)";
const DATE = "2026-12-15";

/**
 * A chatbot the firm built and runs: two transparency duties apply and one point is open, the same
 * as the sample card on the front page (sample-report.test.ts holds them together).
 */
const FACTS: Record<string, string> = {
  ...FULL_SCENARIOS.find((s) => s.id === "H7")!.facts,
  role: "both",
  gpaiModel: "no",
  interaction: "public-direct",
  writesOwnText: "generates",
  onMarketBeforeAug2026: "no",
  emotionOrBiometric: "no",
  publicInterestText: "unknown",
  humanEditorialControl: "no",
};

export function sampleFlow() {
  return restore(
    JSON.stringify({
      started: true,
      confirmed: true,
      company: COMPANY,
      tool: TOOL,
      link: "",
      answers: FACTS,
      order: Object.keys(FACTS),
    }),
  );
}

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
