// Short headlines for the engine's long answer texts. The engine's full sentence is always shown
// under the headline, so no condition is lost. copy.test.ts fails if a long answer has none.
export const HEADLINES: Readonly<Record<string, string>> = {
  "usesAi.yes": "Yes, it uses AI",
  "usesAi.no": "No, only fixed rules",
  "role.provider": "We build it for others",
  "role.deployer": "We use someone else’s tool",
  "role.both": "We build it and run it",
  "interaction.public-direct": "Customers or the public",
  "interaction.staff-direct": "Only staff",
  "interaction.staff-assist-reviewed": "Staff, to draft replies",
  "writesOwnText.generates": "Yes, it creates new content",
  "writesOwnText.selects-only": "No, it picks written answers",
  "writesOwnText.assistive-editing": "No, it only polishes",
  "onMarketBeforeAug2026.yes": "Yes, sold or offered to others",
  "onMarketBeforeAug2026.in-house": "Yes, only used in-house",
  "onMarketBeforeAug2026.no": "No, it is newer",
  "humanEditorialControl.yes": "Yes, both",
  "humanEditorialControl.no": "No, or only a quick check",
};

export function answerText(factId: string, option: { value: string; label: string }) {
  const title = HEADLINES[`${factId}.${option.value}`];
  return title ? { title, detail: option.label } : { title: option.label, detail: undefined };
}
