// Confidence with its reason on every finding (D5.3, D6). Three words, never a score.
import type { StepVerdict } from "./legal-test";

export interface Confidence {
  readonly level: "high" | "medium" | "low";
  readonly reason: string;
}

export interface ConfidenceInput {
  readonly verdict: StepVerdict;
  readonly missingFacts: readonly string[];
  /** The finding rests on the customer's reading of a point the law leaves to judgement. */
  readonly judgement: boolean;
  /** A possible prohibited practice spotted from a single screening answer. */
  readonly indicator?: boolean;
}

export function confidenceFor(input: ConfidenceInput): Confidence {
  if (input.verdict === "cannot-tell") {
    return { level: "low", reason: "Information we need for this finding is still missing." };
  }
  if (input.indicator && input.verdict === "applies") {
    return {
      level: "low",
      reason:
        "This is an indicator from one screening answer; a lawyer has to say whether the practice is prohibited.",
    };
  }
  if (input.missingFacts.length > 0) {
    return { level: "medium", reason: "A missing answer could change a detail such as the date." };
  }
  if (input.judgement) {
    return {
      level: "medium",
      reason: "This rests on how you described a point the law leaves to judgement.",
    };
  }
  return {
    level: "high",
    reason: "This follows directly from your answers, which we have not checked against documents.",
  };
}
