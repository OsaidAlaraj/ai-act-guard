/** Words for the values an expert picks. */
export const ROLE_LABELS = {
  provider: "Provider",
  deployer: "Deployer",
  both: "Provider and deployer",
  unknown: "Cannot be told",
} as const;

export const REVIEW_LABELS = {
  automatic: "No expert needed",
  "compliance-expert": "Compliance expert",
  lawyer: "Lawyer",
} as const;

export const VERDICT_LABELS = { applies: "Applies", "cannot-tell": "Can’t tell yet" } as const;

/** The review level a case was sent at. */
export const LEVEL_LABELS: Readonly<Record<string, string>> = {
  lawyer: "Lawyer",
  "compliance-expert": "Compliance expert",
  automatic: "No expert needed",
};

/** The engine writes its reasons to the customer; an expert reads them about the customer
    (labels.test.ts takes every reason from the engine's own rules). */
const EXPERT_REASONS: Readonly<Record<string, string>> = {
  "You asked to talk to an expert.": "The customer asked for an expert.",
  "Three automated readings of your material disagreed with each other.":
    "Readings of the customer’s material disagreed.",
  "You say the Act does not cover the tool because of how it is used. These exclusions are read narrowly, so a lawyer has to check yours.":
    "The customer says the Act does not cover the tool because of how it is used. These exclusions are read narrowly, so a lawyer has to check this one.",
  "You provide a general-purpose AI model that may carry systemic risk.":
    "The customer provides a general-purpose AI model that may carry systemic risk.",
  "You provide a general-purpose AI model, or may.":
    "The customer provides a general-purpose AI model, or may.",
  "You could not add more information, so an expert takes the case over.":
    "The customer could not add more information, so an expert takes the case over.",
  "You appear to be the provider of a high-risk system, or may be.":
    "The customer appears to be the provider of a high-risk system, or may be.",
  "Your answers and the other material contradict each other, and this is not resolved.":
    "The customer’s answers and other material contradict each other, and this is not resolved.",
};

export const expertReason = (reason: string) =>
  EXPERT_REASONS[reason] ??
  // This one goes on to name the questions the readings disagreed on.
  reason.replace(
    "The AI read your material three times and got different answers about:",
    "Readings of the customer’s material disagreed about:",
  );
