// Stryker disable all: scripted test data, not logic.
// Full-track scripted customers (invented). `facts` lists exactly what the engine asks, in order;
// `applies` and `cannotTell` are in FULL_RULES order.
import type { ReviewLevel } from "../escalation";
import type { Answers } from "../facts";
import type { Role } from "../legal-test";
import type { FullRuleId } from "./rules";

export interface FullScenario {
  readonly id: string;
  readonly title: string;
  readonly facts: Answers;
  readonly role: Role | "unknown";
  readonly applies: readonly FullRuleId[];
  readonly cannotTell: readonly FullRuleId[];
  readonly review: ReviewLevel;
}

const START = { usesAi: "yes", euLink: "yes" };
const NO_PROHIBITED = {
  p5Manipulation: "no",
  p5Scoring: "no",
  p5Biometric: "no",
  p5Emotion: "no",
  p5Sexual: "no",
};
const NO_DEPLOYER_TRANSPARENCY = {
  emotionOrBiometric: "no",
  deepfake: "no",
  publicInterestText: "no",
};
const STAFF_SELECTS = {
  interaction: "staff-direct",
  aiObvious: "yes",
  writesOwnText: "selects-only",
};
const PROVIDER_DUTIES: readonly FullRuleId[] = [
  "Art9",
  "Art10",
  "Art11",
  "Art12",
  "Art13",
  "Art14",
  "Art15",
  "Art16",
];

/** The provider duties added after Art. 16, in rule order (Arts. 53 and 55 need a model of one's own). */
const MORE_PROVIDER_DUTIES: readonly FullRuleId[] = [
  "Art17",
  "Art18",
  "Art20",
  "Art43",
  "Art72",
  "Art73",
];

export const FULL_SCENARIOS: readonly FullScenario[] = [
  {
    id: "H1",
    title: "Private firm using a CV screener",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "deployer",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      changedTool: "no",
      taskType: "material",
      interaction: "staff-direct",
      ...NO_DEPLOYER_TRANSPARENCY,
      publicSector: "no",
      onMarketHighRisk: "no",
      sectorOrCountries: "no",
    },
    role: "deployer",
    applies: ["2-scope", "6-2", "Art4", "Art26", "Art86"],
    cannotTell: [],
    review: "lawyer",
  },
  {
    id: "H2",
    title: "Start-up selling a candidate ranker",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "provider",
      gpaiModel: "no",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      taskType: "material",
      ...STAFF_SELECTS,
      emotionOrBiometric: "no",
      onMarketHighRisk: "yes-unchanged",
      publicCustomers: "no",
      sectorOrCountries: "no",
    },
    role: "provider",
    applies: ["2-scope", "6-2", "Art4"],
    cannotTell: [...PROVIDER_DUTIES, ...MORE_PROVIDER_DUTIES, "49-1"],
    review: "lawyer",
  },
  {
    id: "H3",
    title: "Public body that built its own worker-management tool",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "both",
      gpaiModel: "no",
      hiringUse: "both",
      otherAnnexIII: "no",
      taskType: "material",
      ...STAFF_SELECTS,
      ...NO_DEPLOYER_TRANSPARENCY,
      publicSector: "authority",
      onMarketHighRisk: "yes-unchanged",
      publicCustomers: "yes",
      trainsModels: "no",
      sectorOrCountries: "no",
    },
    role: "both",
    applies: [
      "2-scope",
      "6-2",
      "Art4",
      ...PROVIDER_DUTIES,
      ...MORE_PROVIDER_DUTIES,
      "49-1",
      "Art26",
      "Art86",
      "Art27",
      "49-3",
    ],
    cannotTell: [],
    review: "lawyer",
  },
  {
    id: "H4",
    title: "Provider whose tool only reformats applications",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "provider",
      gpaiModel: "no",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      taskType: "narrow",
      profiling: "no",
      ...STAFF_SELECTS,
      emotionOrBiometric: "no",
      sectorOrCountries: "no",
    },
    role: "provider",
    applies: ["2-scope", "6-3", "Art4", "6-4"],
    cannotTell: [],
    review: "lawyer",
  },
  {
    id: "H5",
    title: "Narrow task claimed, but the tool profiles people",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "provider",
      gpaiModel: "no",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      taskType: "narrow",
      profiling: "yes",
      ...STAFF_SELECTS,
      emotionOrBiometric: "no",
      onMarketHighRisk: "no",
      trainsModels: "yes",
      sectorOrCountries: "no",
    },
    role: "provider",
    applies: ["2-scope", "6-2", "Art4", ...PROVIDER_DUTIES, ...MORE_PROVIDER_DUTIES, "49-1"],
    cannotTell: [],
    review: "lawyer",
  },
  {
    id: "H6",
    title: "Deployer who cannot say what the tool does",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "deployer",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      changedTool: "no",
      taskType: "unknown",
      profiling: "no",
      interaction: "staff-direct",
      ...NO_DEPLOYER_TRANSPARENCY,
      publicSector: "no",
      sectorOrCountries: "no",
    },
    role: "deployer",
    applies: ["2-scope", "Art4"],
    cannotTell: ["6-2", "6-3", "Art26", "Art86"],
    review: "lawyer",
  },
  {
    id: "H7",
    title: "Vendor chatbot, private deployer: nothing high-risk",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      role: "deployer",
      hiringUse: "no",
      otherAnnexIII: "no",
      interaction: "public-direct",
      ...NO_DEPLOYER_TRANSPARENCY,
      publicSector: "no",
      sectorOrCountries: "no",
    },
    role: "deployer",
    applies: ["2-scope", "Art4"],
    cannotTell: [],
    review: "automatic",
  },
  {
    id: "H8",
    title: "Video interviews scored from candidates' emotions",
    facts: {
      ...START,
      ...NO_PROHIBITED,
      p5Emotion: "yes",
      role: "deployer",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      changedTool: "no",
      taskType: "material",
      interaction: "public-direct",
      ...NO_DEPLOYER_TRANSPARENCY,
      emotionOrBiometric: "yes",
      publicSector: "no",
      onMarketHighRisk: "no",
      sectorOrCountries: "no",
    },
    role: "deployer",
    applies: ["2-scope", "5-1-f", "6-2", "50-3", "Art4", "Art26", "Art86"],
    cannotTell: [],
    review: "lawyer",
  },
  {
    id: "H9",
    title: "No link to the EU",
    facts: { usesAi: "yes", euLink: "no" },
    role: "unknown",
    applies: [],
    cannotTell: [],
    review: "automatic",
  },
];
