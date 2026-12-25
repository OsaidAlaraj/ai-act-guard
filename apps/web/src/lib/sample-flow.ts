// The invented company behind the sample PDF and the sample card on the front page.
import { FULL_SCENARIOS } from "@aag/engine";
import { restore } from "./flow";

const COMPANY = "Orchard Support Ltd";
export const TOOL = "Orchard Reply (sample)";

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
