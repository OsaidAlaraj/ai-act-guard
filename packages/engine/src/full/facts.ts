// Stryker disable all: question wording and catalogue data. Each mutant here reruns the whole suite.
// The full-track catalogue (adr-006): every transparency fact plus the Art. 5 screen, scope, role
// change, Annex III, Art. 6(3) and provider product questions. The order is the order of asking.
import { FACTS, type Fact, type FactOption } from "../facts";

const UNKNOWN: FactOption = { value: "unknown", label: "I don’t know" };
const NO: FactOption = { value: "no", label: "No" };
const options = (...pairs: [string, string][]): FactOption[] => [
  ...pairs.map(([value, label]) => ({ value, label })),
  UNKNOWN,
];
const yesNo: FactOption[] = [{ value: "yes", label: "Yes" }, NO, UNKNOWN];

function shared(id: string): Fact {
  const fact = FACTS.find((f) => f.id === id);
  if (!fact) throw new Error(`Unknown shared fact "${id}"`);
  return fact;
}

export const FULL_FACTS: readonly Fact[] = [
  {
    ...shared("usesAi"),
    question: "Does the tool use AI to work out its results?",
    options: options(
      ["yes", "Yes, it uses AI or machine learning to work out its results"],
      ["no", "No, it only follows fixed rules a person wrote"],
    ),
  },
  {
    id: "euLink",
    step: "start",
    question:
      "Is your business in the EU, is the tool offered in the EU, or is what it produces used in the EU, or does the tool affect people in the EU?",
    why: "The AI Act also reaches businesses outside the EU that offer a tool in the EU or whose tool’s output is used there, and covers affected people in the EU (Article 2(1)).",
    options: yesNo,
  },
  {
    id: "p5Manipulation",
    step: "prohibited",
    question:
      "Does the tool push people into decisions they would not otherwise take, in a way that harms them or could?",
    why: "Article 5 bans hidden, manipulative or deceptive techniques, and exploiting a person’s age, disability or situation, where this causes or is likely to cause significant harm.",
    options: options(
      ["manipulation", "Yes, through hidden, manipulative or deceptive techniques"],
      ["vulnerability", "Yes, by exploiting age, disability or a social or economic situation"],
      ["both", "Both of these"],
      ["no", "No"],
    ),
  },
  {
    id: "p5Scoring",
    step: "prohibited",
    question:
      "Does the tool score people over time for unrelated or disproportionate treatment, or predict who will commit a crime from their profile?",
    why: "Article 5 bans this kind of social scoring, and crime prediction based only on profiling or personality.",
    options: options(
      ["social", "Yes, social scoring"],
      ["crime", "Yes, predicting crime"],
      ["both", "Both of these"],
      ["no", "No"],
    ),
  },
  {
    id: "p5Biometric",
    step: "prohibited",
    question: "Does the tool do any of these with faces, voices or other biometric data?",
    why: "Article 5 bans building face databases by untargeted scraping, inferring sensitive traits from biometrics, and real-time remote identification in public places for law enforcement (with narrow exceptions).",
    options: options(
      ["scraping", "Builds or grows a face database by scraping the internet or CCTV"],
      [
        "sensitive",
        "Infers race, political opinions, union membership, beliefs, sex life or sexual orientation",
      ],
      ["remote-id", "Identifies people at a distance in real time for law enforcement"],
      ["several", "More than one of these"],
      ["no", "None of these"],
    ),
  },
  {
    id: "p5Emotion",
    step: "prohibited",
    question:
      "Does the tool infer the emotions of workers, job applicants or students from their face, voice or other biometric data?",
    why: "Article 5 bans this at work and in education, except for medical or safety reasons. The Commission’s non-binding guidelines include job applicants.",
    options: options(
      ["yes", "Yes"],
      ["medical-safety", "Yes, but only for medical or safety reasons"],
      ["no", "No"],
    ),
  },
  {
    id: "p5Sexual",
    step: "prohibited",
    question:
      "Can the tool create or alter sexually explicit or intimate images, video or audio of real people, or of children?",
    why: "Since 2 December 2026 Article 5 bans this without the person’s consent, and for child sexual abuse material, including where it is a foreseeable use without adequate safeguards.",
    options: options(
      ["intimate", "Yes, of identifiable people without their consent"],
      ["children", "Yes, of children"],
      ["both", "Both of these"],
      ["no", "No"],
    ),
  },
  shared("role"),
  {
    id: "hiringUse",
    step: "high-risk",
    question: "Is the tool used in recruitment, or in decisions about people’s work?",
    why: "Recruitment and worker-management tools are a listed high-risk area (Article 6(2) and Annex III, point 4).",
    options: options(
      [
        "recruitment",
        "Recruitment: targeting job ads, screening applications, assessing candidates",
      ],
      [
        "workforce",
        "Managing workers: decisions on terms, promotion or dismissal, allocating tasks based on individual behaviour or personal traits, or monitoring and evaluating people",
      ],
      ["both", "Both of these"],
      ["no", "Neither"],
    ),
  },
  {
    id: "otherAnnexIII",
    step: "high-risk",
    question:
      "Is it used in another listed high-risk area, or as a safety part of a regulated product?",
    why: "Other areas and regulated products can also make a tool high-risk (Article 6 and Annex III). This version does not assess them, so an expert would.",
    options: options(
      [
        "area",
        "Yes: biometrics, critical infrastructure, education, essential services such as credit or benefits, law enforcement, migration, justice or elections",
      ],
      ["product", "Yes: a safety part of a regulated product, or itself such a product"],
      ["no", "No"],
    ),
  },
  {
    id: "changedTool",
    step: "high-risk",
    question:
      "Have you put your own name on this tool, substantially changed it, or started using it for a purpose its maker did not intend?",
    why: "Any of these can make you the provider of a high-risk system, with the provider’s duties (Article 25(1)).",
    options: options(
      ["name", "We put our own name or trademark on it"],
      ["substantial", "We substantially changed it"],
      ["purpose", "We use it for a purpose its maker did not intend"],
      ["no", "No"],
    ),
  },
  {
    id: "taskType",
    step: "exemption",
    question: "What does the tool do in that process?",
    why: "A listed tool is not high-risk if it only does one of a few limited tasks and does not materially influence decisions (Article 6(3)). The exceptions are read narrowly.",
    options: options(
      ["material", "It scores, ranks, filters, recommends or decides about people"],
      ["narrow", "Only a narrow procedural step, such as sorting files or changing format"],
      ["improve", "Only improves the result of work a person has already finished"],
      [
        "patterns",
        "Only flags departures from a person’s earlier decision patterns, with proper human review",
      ],
      ["preparatory", "Only a preparatory task before a person’s own assessment"],
    ),
  },
  {
    id: "profiling",
    step: "exemption",
    question:
      "Does the tool use personal data to evaluate people, for example their skills, performance, behaviour or reliability?",
    why: "A listed tool that profiles people is always high-risk (Article 6(3)).",
    options: yesNo,
  },
  ...FACTS.filter((f) => f.step === "transparency"),
  {
    id: "publicSector",
    step: "verdict",
    question: "Is your business a public body, or does it provide a public service?",
    why: "Public bodies and private providers of public services have extra duties when they use high-risk tools (Article 27 and Article 49(3)).",
    options: options(
      ["authority", "We are a public authority or body, or act on behalf of one"],
      ["public-service", "We are a private business providing a public service"],
      ["no", "No"],
    ),
  },
  {
    id: "onMarketHighRisk",
    step: "verdict",
    question:
      "Was this tool already on the market or in use before 2 December 2027, or will it be?",
    why: "High-risk tools already on the market before 2 December 2027 are treated differently until their design changes significantly (Article 111(2)).",
    options: options(
      ["yes-unchanged", "Yes, and we do not expect significant design changes"],
      ["changing", "Yes, but its design will change significantly"],
      ["no", "No, not yet"],
    ),
  },
  {
    id: "publicCustomers",
    step: "verdict",
    question: "Is the tool meant to be used by public authorities?",
    why: "High-risk tools already on the market that public authorities use must be brought into line by 2 August 2030 (Article 111(2)).",
    options: yesNo,
  },
  {
    id: "trainsModels",
    step: "verdict",
    question: "Was the tool built by training AI models with data?",
    why: "The data duties differ for tools that are not built by training models (Article 10(6)).",
    options: yesNo,
  },
  {
    id: "sectorOrCountries",
    step: "verdict",
    question:
      "Is the tool used in several countries, or in a sector with its own rules, such as finance or health?",
    why: "Other laws may apply alongside the AI Act, and an expert should check how they fit together.",
    options: yesNo,
  },
];
