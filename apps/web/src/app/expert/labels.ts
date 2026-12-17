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

/** The engine writes its reasons to the customer; an expert reads them about the customer. */
const EXPERT_REASONS: Readonly<Record<string, string>> = {
  "You asked to talk to an expert.": "The customer asked for an expert.",
  "Three automated readings of your material disagreed with each other.":
    "Readings of the customer’s material disagreed.",
  "You could not add more information, so an expert takes the case over.":
    "The customer could not add more information, so an expert takes the case over.",
  "You appear to be the provider of a high-risk system, or may be.":
    "The customer appears to be the provider of a high-risk system, or may be.",
  "Your answers and the other material contradict each other, and this is not resolved.":
    "The customer’s answers and other material contradict each other, and this is not resolved.",
};

export const expertReason = (reason: string) => EXPERT_REASONS[reason] ?? reason;
