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
  "p5Manipulation.manipulation": "Yes, manipulative techniques",
  "p5Manipulation.vulnerability": "Yes, exploits vulnerability",
  "p5Biometric.scraping": "Scrapes faces into a database",
  "p5Biometric.sensitive": "Infers sensitive traits",
  "p5Biometric.remote-id": "Live remote identification",
  "p5Emotion.medical-safety": "Only for medical or safety reasons",
  "p5Sexual.intimate": "Yes, of people without consent",
  "hiringUse.recruitment": "Yes, recruitment",
  "hiringUse.workforce": "Yes, managing workers",
  "otherAnnexIII.area": "Yes, another listed area",
  "otherAnnexIII.product": "Yes, in a regulated product",
  "scopeExclusion.military": "Only military or security",
  "scopeExclusion.research": "Only scientific research",
  "scopeExclusion.prerelease": "Still in testing, not yet in use",
  "scopeExclusion.personal": "A private person, personal use",
  "scopeExclusion.opensource": "Free and open-source licence",
  "supplyRole.importer": "We bring it in from outside the EU",
  "supplyRole.distributor": "We resell or supply it",
  "productSection.a": "Section A: toys, lifts, devices",
  "productSection.b": "Section B: vehicles, aviation, rail",
  "companySize.sme": "Small or medium-sized (SME)",
  "gpaiModel.no": "No, we only use models",
  "gpaiModel.yes": "Yes, we provide such a model",
  "systemicRisk.yes": "Yes, or the Commission named it",
  "annexArea.remote-biometric": "Identifying people at a distance",
  "annexArea.biometric-categorisation": "Sorting people by sensitive traits",
  "annexArea.infrastructure": "Critical infrastructure",
  "annexArea.emotion": "Recognising emotions",
  "annexArea.education": "Education and training",
  "annexArea.public-benefits": "Public benefits and services",
  "annexArea.credit": "Credit scoring",
  "annexArea.insurance": "Life and health insurance",
  "annexArea.emergency": "Emergency calls and dispatch",
  "annexArea.law-enforcement": "Police and law enforcement",
  "annexArea.migration": "Migration, asylum, borders",
  "annexArea.justice": "Courts and dispute settlement",
  "annexArea.elections": "Influencing elections",
  "annexArea.elsewhere": "None of these fits exactly",
  "productRoute.third-party": "Yes, an outside safety check",
  "productRoute.none": "No outside check needed",
  "changedTool.purpose": "We changed what it is used for",
  "taskType.material": "It scores or decides about people",
  "taskType.narrow": "A narrow procedural step",
  "taskType.improve": "Polishes finished human work",
  "taskType.patterns": "Checks a person’s decisions",
  "taskType.preparatory": "A preparatory task only",
  "publicSector.authority": "A public body",
  "publicSector.public-service": "A private public-service provider",
  "onMarketHighRisk.yes-unchanged": "Yes, no big design changes",
  "onMarketHighRisk.changing": "Yes, but the design will change",
};

/** Answers whose full sentence only says the headline again: one line is shown. */
export const REPEATS: ReadonlySet<string> = new Set([
  "usesAi.no",
  "p5Emotion.medical-safety",
  "writesOwnText.generates",
  "writesOwnText.selects-only",
  "writesOwnText.assistive-editing",
  "humanEditorialControl.no",
  "publicSector.public-service",
  "onMarketHighRisk.yes-unchanged",
]);

export function answerText(factId: string, option: { value: string; label: string }) {
  const key = `${factId}.${option.value}`;
  const title = HEADLINES[key];
  if (!title) return { title: option.label, detail: undefined };
  return { title, detail: REPEATS.has(key) ? undefined : option.label };
}

/** A full label that only repeats its headline at length is left out. */
export const adds = ({ title, detail }: ReturnType<typeof answerText>) =>
  detail !== undefined && detail !== title && detail !== `${title}.`;
