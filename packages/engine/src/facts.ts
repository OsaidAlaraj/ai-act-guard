// The chatbot fact catalogue (T-002, adr-004), ordered by legal-test step, then question order.
// The order matters: the engine asks the first fact that is relevant given the answers so far.
import type { LegalTestStep } from "./legal-test";

export interface FactOption {
  readonly value: string;
  readonly label: string;
}

export interface Fact {
  readonly id: string;
  readonly step: LegalTestStep;
  readonly question: string;
  /** Plain words for someone new to the law. */
  readonly help?: string;
  readonly why: string;
  readonly options: readonly FactOption[];
}

/** Answers keyed by fact id. An unanswered fact is absent; "I don't know" is "unknown". */
export type Answers = Readonly<Record<string, string>>;

const UNKNOWN: FactOption = { value: "unknown", label: "I don’t know" };

const yesNo = (yes: string, no: string): FactOption[] => [
  { value: "yes", label: yes },
  { value: "no", label: no },
  UNKNOWN,
];

export const FACTS: readonly Fact[] = [
  {
    id: "usesAi",
    step: "start",
    question: "Does the tool use AI?",
    help: "AI here means the tool works out its own output from what goes in, for example a chatbot that writes its own replies, or a model that ranks or predicts. A tool that only follows rules a person typed in, even a chatbot, is not AI.",
    why: "The AI Act only covers AI systems: systems that infer from their input how to generate outputs (Article 3(1)). A bot that uses machine learning to pick a fixed answer is still an AI system.",
    options: [
      { value: "yes", label: "Yes, it works things out itself (AI or machine learning)" },
      { value: "no", label: "No, it only follows fixed rules a person wrote" },
      UNKNOWN,
    ],
  },
  {
    id: "role",
    step: "role",
    question: "Who made the tool, and who uses it?",
    help: "The law gives the maker (the “provider”) and the user (the “deployer”) different duties.",
    why: "Some duties fall on the provider who develops the tool, others on the deployer who uses it (Article 3(3) and 3(4)). Running your own system makes you its deployer too.",
    options: [
      {
        value: "provider",
        label: "We made it, or had it made or substantially changed, and only offer it to others",
      },
      {
        value: "deployer",
        label: "Someone else made it, and we use it without substantially changing it",
      },
      {
        value: "both",
        label: "We made it, or had it made or substantially changed, and we also use it ourselves",
      },
      UNKNOWN,
    ],
  },
  {
    id: "interaction",
    step: "transparency",
    question: "Who talks to the tool directly?",
    help: "People who talk to an AI directly must be told it is AI.",
    why: "People who interact with an AI system directly must be told it is AI (Article 50(1)). Customers who only receive replies that staff reviewed are not talking to the AI, but the staff using the tool are.",
    options: [
      { value: "public-direct", label: "Customers or the public talk to it" },
      {
        value: "staff-direct",
        label: "Only staff talk to it (yours or your customers’)",
      },
      {
        value: "staff-assist-reviewed",
        label: "Staff use it to draft replies, then check and send them",
      },
      UNKNOWN,
    ],
  },
  {
    id: "aiObvious",
    step: "transparency",
    question: "Would those staff clearly know they are using AI?",
    help: "If it is obvious to a sensible, informed person, no notice is needed. This exception is read narrowly.",
    why: "No notice is needed where it is obvious to a reasonably well-informed person that they are dealing with an AI (Article 50(1)). The Commission reads this exception narrowly, for example for trained, AI-literate staff.",
    options: yesNo("Yes, it is obvious to them", "No, or not always"),
  },
  {
    id: "writesOwnText",
    step: "transparency",
    question: "Does the tool create new content?",
    help: "New text, images, audio or video made by AI usually has to be marked as AI-made.",
    why: "Providers of tools that generate text, audio, images or video must mark the output as AI-generated (Article 50(2)), unless the tool only does standard editing.",
    options: [
      { value: "generates", label: "Yes, it writes or creates new content" },
      { value: "selects-only", label: "No, it only picks from answers people wrote" },
      {
        value: "assistive-editing",
        label: "No, it only corrects or polishes what a person wrote",
      },
      UNKNOWN,
    ],
  },
  {
    id: "onMarketBeforeAug2026",
    step: "transparency",
    question: "Was the tool already sold, offered or in use before 2 August 2026?",
    help: "Older content generators had until 2 December 2026 to start marking their output.",
    why: "Generators placed on the market before 2 August 2026 have until 2 December 2026 to mark their output (Article 111(4)). The Commission’s non-binding guidelines also extend this to tools only put into service (used in-house) by then.",
    options: [
      {
        value: "yes",
        label: "Yes, it was placed on the market (sold or offered to anyone else)",
      },
      {
        value: "in-house",
        label: "Yes, but only used inside our own business",
      },
      { value: "no", label: "No, it is newer" },
      UNKNOWN,
    ],
  },
  {
    id: "emotionOrBiometric",
    step: "transparency",
    question:
      "Does the tool read people’s feelings or intentions, or sort people into groups, from their face, voice, body or other biometric data?",
    help: "For example guessing mood from a camera, or age group from a voice. Reading typed text alone does not count.",
    why: "Deployers of emotion recognition or biometric categorisation systems must tell the people exposed to them (Article 50(3)). These systems work from biometric data, not from typed text alone (Article 3(39) and 3(40)).",
    options: yesNo("Yes", "No, or it only reads typed text"),
  },
  {
    id: "deepfake",
    step: "transparency",
    question:
      "Can it make or change pictures, audio or video that resembles existing persons, objects, places, entities or events and would falsely appear to be real?",
    help: "This is what the law calls a “deep fake”: made or changed by AI, and believable enough that someone could take it as genuine.",
    why: "Deployers must disclose deep fakes (Article 50(4)). That is the law’s definition of a deep fake (Article 3(60)).",
    options: yesNo("Yes", "No"),
  },
  {
    id: "publicInterestText",
    step: "transparency",
    question: "Do you publish its text to inform the public about matters of public interest?",
    help: "For example news, health, safety or politics. Ads and private replies are usually not this.",
    why: "Deployers must disclose AI-generated text published to inform the public on matters of public interest (Article 50(4)).",
    options: yesNo("Yes", "No"),
  },
  {
    id: "humanEditorialControl",
    step: "transparency",
    question:
      "Before publishing, does someone properly check that text and take responsibility for it?",
    help: "A quick glance for typos does not count.",
    why: "The disclosure duty for public-interest text does not apply where the text had real human review or editorial control and someone holds editorial responsibility (Article 50(4)). A quick surface check does not count.",
    options: [
      {
        value: "yes",
        label: "Yes, both: a real check, and a named person or organisation is responsible",
      },
      { value: "no", label: "No, or only a quick look" },
      UNKNOWN,
    ],
  },
];
