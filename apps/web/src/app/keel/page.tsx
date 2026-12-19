import { FULL_SCENARIOS, runFull } from "@aag/engine";
import { Gallery } from "./Gallery";

export const metadata = {
  title: "Keel parts",
  robots: { index: false, follow: false },
};

/** Every shared part of the Keel look on real engine output (T-044). Not linked, not in the sitemap. */
export default function KeelPartsPage() {
  const scenario = FULL_SCENARIOS[0]!;
  const rules = runFull(scenario.facts).result.obligations.filter((o) => o.ruleId !== "2-scope");
  return <Gallery rules={rules.map((o) => ({ id: o.ruleId, verdict: o.verdict }))} />;
}
