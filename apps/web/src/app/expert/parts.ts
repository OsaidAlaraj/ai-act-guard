// The parts of a reference answer (D15): the role, each step of the legal test, the review level
// and the articles that must be cited.
import { LEGAL_TEST_STEPS } from "@aag/engine";
import { STEP_NAMES } from "../../lib/flow";

export const REFERENCE_LABELS: Readonly<Record<string, string>> = {
  "expected-role": "Expected role",
  ...Object.fromEntries(LEGAL_TEST_STEPS.map((step) => [step, `Step: ${STEP_NAMES[step]}`])),
  escalation: "Expected review level",
  articles: "Articles that must be cited",
};

export const REFERENCE_PARTS = Object.keys(REFERENCE_LABELS);
