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
};
