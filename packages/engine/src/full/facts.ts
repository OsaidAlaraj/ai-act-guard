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
  },
  {
    id: "euLink",
    step: "start",
    question:
      "Are you in the EU, is the tool offered or its results used there, or does it affect people in the EU?",
    help: "It does if your business is in the EU, you offer the tool there, what it produces is used there, or it affects people there.",
    why: "The AI Act also reaches businesses outside the EU that offer a tool in the EU or whose tool’s output is used there, and covers affected people in the EU (Article 2(1)).",
    options: options(["yes", "Yes, at least one of these"], ["no", "No, none of these"]),
  },
  {
    id: "scopeExclusion",
    step: "start",
    question: "Is the tool used only for one of these purposes?",
    help: "The AI Act leaves some uses out completely. Pick one only if it is the tool’s only use; a tool that also has an ordinary business use is not left out.",
    why: "Article 2 leaves out AI used exclusively for military, defence or national security, AI made and used for the sole purpose of scientific research, research and testing before a tool is sold or put into use, private non-professional use by a person, and most free and open-source tools.",
    options: options(
      ["military", "Only for military, defence or national security"],
      ["research", "Only for scientific research, and built for that sole purpose"],
      [
        "prerelease",
        "Still in research, testing or development, not yet sold or put into use (testing in real conditions does not count)",
      ],
      ["personal", "Used by a private person only, for a personal non-professional activity"],
      ["opensource", "Released under a free and open-source licence"],
      ["none", "None of these"],
    ),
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
    id: "gpaiModel",
    step: "role",
    question: "Do you offer an AI model that can do many different tasks, for others to build on?",
    help: "For example a large language model you trained or fine-tuned heavily and make available to other companies. Using someone else’s model inside your own product does not count.",
    why: "Providers of general-purpose AI models carry their own duties, apart from those for AI systems (Articles 51 to 55).",
    options: options(
      ["yes", "Yes, we provide such a model"],
      ["no", "No, we use other companies’ models, or none"],
    ),
  },
  {
    id: "systemicRisk",
    step: "role",
    question: "Was that model trained with more than 10^25 floating point operations of computing?",
    help: "That is a very large training run. If you are not sure, the Commission can also name a model as carrying systemic risk.",
    why: "A general-purpose model trained with more than 10^25 operations is presumed to carry systemic risk, which adds duties (Articles 51(2) and 55).",
    options: options(
      ["yes", "Yes, more than that, or the Commission named it"],
      ["no", "No, less than that"],
    ),
  },
  {
    id: "hiringUse",
    step: "high-risk",
    question: "Is the tool used to hire people or to manage them at work?",
    help: "These uses are on the law’s high-risk list.",
    why: "Recruitment and worker-management tools are a listed high-risk area (Article 6(2) and Annex III, point 4).",
    options: options(
      ["recruitment", "Hiring: targeting job ads, sorting applications, assessing candidates"],
      [
        "workforce",
        "Managing staff: terms, promotion or dismissal, giving out tasks based on individual behaviour or personal traits, or monitoring and evaluating people",
      ],
      ["both", "Both hiring and managing staff"],
      ["no", "Neither"],
    ),
  },
  {
    id: "otherAnnexIII",
    step: "high-risk",
    question:
      "Is it used in a sensitive area other than hiring and managing staff, or as a safety part of a product?",
    help: "The law lists more high-risk areas, and products with their own safety rules can be high-risk too.",
    why: "Other areas listed in Annex III, and tools that are a safety part of a regulated product, can also be high-risk (Article 6(1) and (2)).",
    options: options(
      [
        "area",
        "Yes: biometrics, critical infrastructure, education, essential services (such as credit or benefits), law enforcement, migration, the justice system or elections",
      ],
      ["product", "Yes: it is a regulated product, or a safety part of one"],
      ["no", "No"],
    ),
  },
  {
    id: "annexArea",
    step: "high-risk",
    question: "Which of these areas is it used in?",
    help: "Pick the closest one. These are the areas Annex III of the law lists as high-risk; a lawyer checks the details.",
    why: "Each listed area is a separate point of Annex III, and the points differ in which duties follow (Article 6(2), Annex III points 1 to 3 and 5 to 8).",
    options: options(
      [
        "remote-biometric",
        "Identifying people from their face or body at a distance, not only confirming who someone says they are",
      ],
      [
        "biometric-categorisation",
        "Sorting people into groups by sensitive traits worked out from their biometric data",
      ],
      ["emotion", "Recognising people’s emotions from their biometric data, such as face or voice"],
      [
        "infrastructure",
        "A safety part in running digital infrastructure, road traffic, or the supply of water, gas, heating or electricity",
      ],
      [
        "education",
        "Education and training: admission, assessing learning, the right level of education, or spotting cheating in tests",
      ],
      [
        "public-benefits",
        "A public body, or someone acting for one, deciding who gets or keeps essential public benefits and services, including healthcare",
      ],
      ["credit", "Judging people’s creditworthiness or credit score (not detecting fraud)"],
      ["insurance", "Assessing risk and setting prices for life or health insurance"],
      [
        "emergency",
        "Emergency calls, dispatching emergency services, or sorting emergency patients",
      ],
      ["law-enforcement", "Used by or for the police or other law enforcement authorities"],
      ["migration", "Migration, asylum or border control"],
      [
        "justice",
        "Helping a court, or settling disputes outside court, by researching and interpreting facts and the law",
      ],
      [
        "elections",
        "Influencing how people vote in an election or referendum, where voters are directly exposed to its output",
      ],
      ["elsewhere", "None of these fits exactly"],
    ),
  },
  {
    id: "productRoute",
    step: "high-risk",
    question: "Does the product need a third-party safety check before it is sold?",
    help: "Some products, such as medical devices, lifts or toys, must pass a safety check by an outside body before sale, under their own product law. A safety part is one meant to prevent or reduce risks to health or safety, or to property, or one whose failure would endanger them; help, speed-up, convenience or quality-check features alone do not count, and a check needed only for radio or electromagnetic reasons does not count.",
    why: "A tool that is a safety part of such a product, or is itself such a product, is high-risk only if the product must undergo that outside check (Article 6(1)).",
    options: options(
      [
        "third-party",
        "Yes: the tool is a safety part of it, or is the product, and an outside body must check it before sale",
      ],
      ["none", "No outside check is needed, or the tool is not a safety part of the product"],
    ),
  },
  {
    id: "productSection",
    step: "high-risk",
    question: "Which list is the product’s safety law on?",
    help: "Annex I of the law has two lists. Section A covers, among others, toys, lifts, radio equipment, pressure equipment, cableways, protective equipment, gas appliances, medical devices and in vitro diagnostic devices. Section B covers civil aviation security, two- and three-wheel vehicles, agricultural and forestry vehicles, marine equipment, rail interoperability, motor vehicles, civil aviation and machinery. If you are unsure, say so: a lawyer places it.",
    why: "For products on the Section B list only Article 6(1) and Articles 102 to 112 of the AI Act apply; the other duties reach a product on the Section A list (Article 2(2) and Annex I).",
    options: options(
      ["a", "Section A: toys, lifts, radio equipment, medical devices or similar"],
      ["b", "Section B: vehicles, aviation, rail, marine equipment, machinery or similar"],
    ),
  },
  {
    id: "changedTool",
    step: "high-risk",
    question: "Have you made this tool your own in any of these ways?",
    help: "Each one can make you its “provider”, with the maker’s duties.",
    why: "Any of these can make you the provider of a high-risk system, with the provider’s duties (Article 25(1)).",
    options: options(
      ["name", "We put our name or brand on it"],
      ["substantial", "We changed it substantially"],
      [
        "purpose",
        "We use it for something its maker did not intend, which puts it on the high-risk list",
      ],
      ["no", "None of these"],
    ),
  },
  {
    id: "taskType",
    step: "exemption",
    question: "How much does the tool influence decisions about people?",
    help: "A tool on the high-risk list may be let off if it only does a small supporting task.",
    why: "A listed tool is not high-risk if it only does one of a few limited tasks and does not materially influence decisions (Article 6(3)). The exceptions are read narrowly.",
    options: options(
      ["material", "It scores, ranks, filters, recommends or decides"],
      ["narrow", "Only a narrow procedural task, such as sorting files or changing format"],
      ["improve", "Only improves work a person already finished"],
      [
        "patterns",
        "Only flags where a person’s decisions change pattern, and a person properly reviews it",
      ],
      ["preparatory", "Only prepares material before a person assesses"],
    ),
  },
  {
    id: "profiling",
    step: "exemption",
    question: "Does it use personal data to judge people?",
    help: "For example their skills, performance, behaviour or reliability. The law calls this profiling.",
    why: "A listed tool that profiles people is always high-risk (Article 6(3)).",
    options: yesNo,
  },
  ...FACTS.filter((f) => f.step === "transparency"),
  {
    id: "publicSector",
    step: "verdict",
    question: "Are you a public body, or do you provide a public service?",
    help: "Public bodies and public-service providers have extra duties with high-risk tools.",
    why: "Public bodies and private providers of public services have extra duties when they use high-risk tools (Article 27 and Article 49(3)).",
    options: options(
      ["authority", "We are a public body, or act for one"],
      [
        "public-service",
        "We are a private business providing a public service (not on a public body’s behalf)",
      ],
      ["no", "Neither"],
    ),
  },
  {
    id: "onMarketHighRisk",
    step: "verdict",
    question: "Has the tool been, or will it be, sold, offered or in use before 2 December 2027?",
    help: "What counts is when the first unit of the same type and model was sold or put into use. Older high-risk tools are treated differently only while their design does not change significantly.",
    why: "High-risk tools already on the market before 2 December 2027 are treated differently until their design changes significantly (Article 111(2)).",
    options: options(
      ["yes-unchanged", "Yes, and its design will stay much the same"],
      ["changing", "Yes, but its design will change a lot"],
      ["no", "No"],
    ),
  },
  {
    id: "publicCustomers",
    step: "verdict",
    question: "Is the tool meant to be used by public bodies?",
    help: "Older high-risk tools used by public bodies must meet the rules by 2 August 2030.",
    why: "High-risk tools already on the market that public authorities use must be brought into line by 2 August 2030 (Article 111(2)).",
    options: yesNo,
  },
  {
    id: "providerBase",
    step: "verdict",
    question: "Is your company established in the EU?",
    help: "Established means that your company is set up in an EU country.",
    why: "A provider established outside the EU must appoint an authorised representative in the EU before making a high-risk tool or a general-purpose AI model available there (Articles 22 and 54).",
    options: options(["eu", "Yes, in an EU country"], ["outside", "No, outside the EU"]),
  },
  {
    id: "supplyRole",
    step: "verdict",
    question: "Do you also bring this tool into the EU, or pass on a tool someone else made?",
    help: "An importer is established in the EU and places on the EU market a tool that carries the name or brand of a company outside the EU. A distributor supplies a tool in the EU without being its maker or importer.",
    why: "Importers and distributors of high-risk tools have their own duties, apart from the provider and the deployer (Articles 23 and 24).",
    options: options(
      ["importer", "Yes, we bring it into the EU from a maker outside the EU"],
      [
        "distributor",
        "Yes, we resell or supply it in the EU, and we are neither its maker nor its importer",
      ],
      ["no", "No, neither"],
    ),
  },
  {
    id: "realWorldTest",
    step: "verdict",
    question: "Do you test the tool on real people or in real settings before it is on the market?",
    help: "For example a trial with real job applicants or customers outside a lab. Testing inside a regulatory sandbox run by an authority is a different route.",
    why: "Testing a high-risk tool in real-world conditions before it is sold is allowed only under a plan the authority has agreed to, with the consent of the people tested (Articles 60 and 61).",
    options: yesNo,
  },
  {
    id: "thirdPartyParts",
    step: "verdict",
    question:
      "Does the tool build in AI models, tools, services, components or processes from another company?",
    help: "For example a model from a model provider, a cloud service or a data pipeline you bought. Free and open-source tools you take from the public do not count, unless they are general-purpose AI models.",
    why: "A provider of a high-risk system and the third party that supplies parts used in it must agree in writing what information and technical access the provider needs to meet its duties (Article 25(4)).",
    options: yesNo,
  },
  {
    id: "companySize",
    step: "verdict",
    question: "How big is your company?",
    help: "The law uses the EU’s own definitions of a small or medium-sized business (SME, including start-ups) and a small mid-cap company (SMC). Say “I don’t know” if unsure.",
    why: "SMEs and small mid-caps may use a simplified form for technical documentation, their quality system may be lighter, and their fines are capped at the lower amount (Articles 11(1), 17(2), 99(6) and (6a); definitions in Article 3(14a) and (14b)).",
    options: options(
      ["sme", "A small or medium-sized business (SME), including a start-up"],
      ["smc", "A small mid-cap company (SMC)"],
      ["large", "Larger than that"],
    ),
  },
  {
    id: "trainsModels",
    step: "verdict",
    question: "Was the tool built by training AI models on data?",
    help: "The duties about data differ if no model was trained.",
    why: "The data duties differ for tools that are not built by training models (Article 10(6)).",
    options: yesNo,
  },
  {
    id: "sectorOrCountries",
    step: "verdict",
    question:
      "Is the tool used in more than one country, or in a field with its own rules, such as finance or health?",
    help: "If so, other laws may apply alongside this one, and an expert should check how they fit.",
    why: "Other laws may apply alongside the AI Act, and an expert should check how they fit together.",
    options: options(["yes", "Yes, at least one of these"], ["no", "No, neither"]),
  },
];
