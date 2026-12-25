// Fix guidance (T-053): for each to-do the report produces, numbered steps, what to prepare, what
// to ask the tool's vendor, and the knowledge-base provision each line comes from. Written by hand
// from the knowledge base; no model writes or rewords any of it. Wording follows one rule: "the Act
// requires" only for what the cited text says, "one way to do this" or "ask a lawyer" for the rest.
// Owner and effort come from the report's own next step (one measurement); size is derived from effort.
import type { FullRuleId } from "./full/rules";
import type { Role } from "./legal-test";
import { tasksFor } from "./tasks";

export type Size = "small" | "medium" | "large";
export const SIZE_LABEL: Readonly<Record<Size, string>> = {
  small: "Small (indicative estimate)",
  medium: "Medium (indicative estimate)",
  large: "Large (indicative estimate)",
};

/** The effort words the next steps print. A word not listed here throws, so a new one is mapped on purpose. */
const SIZE_OF_EFFORT: Readonly<Record<string, Size>> = {
  "under an hour": "small",
  "a day": "small",
  "a few days": "small",
  days: "medium",
  weeks: "medium",
  months: "large",
};

export function sizeOfEffort(effort: string): Size {
  const size = SIZE_OF_EFFORT[effort];
  if (!size) throw new Error(`No size for the effort word "${effort}"`);
  return size;
}

/** One line of guidance and the knowledge-base provision it comes from. */
export type GuidanceLine = readonly [text: string, provisionId: string];

export interface GuidanceEntry {
  readonly steps: readonly GuidanceLine[];
  readonly prepare: readonly GuidanceLine[];
  readonly askVendor: readonly GuidanceLine[];
  /** Why nothing is asked of a vendor, when `askVendor` is empty. */
  readonly noVendorAsk?: string;
}

/** A to-do's guidance is keyed by its rule, or by one of the two steps that belong to no single rule. */
export type GuideKey = FullRuleId | "lawyer-2027" | "vendor-notice";

export interface Guidance extends GuidanceEntry {
  readonly key: GuideKey;
  readonly owner: string;
  readonly effort: string;
  readonly size: Size;
  readonly sizeLabel: string;
}

/**
 * A guidance line may cite a provision its rule does not list, when the line is about it. Each such
 * pair is named here with the reason; a test fails on one that no line uses.
 */
export const EXTRA_SOURCES: readonly { rule: FullRuleId; provision: string; reason: string }[] = [
  {
    rule: "50-3",
    provision: "AIA-Art5-1-f",
    reason: "Emotion inference at work is banned: the first check before any notice.",
  },
  { rule: "49-1", provision: "AIA-AnnexVIII", reason: "Annex VIII lists what the entry holds." },
  {
    rule: "Art23",
    provision: "AIA-Art47",
    reason: "Names the written declaration the Act requires.",
  },
  {
    rule: "Art24",
    provision: "AIA-Art47",
    reason: "Names the written declaration the Act requires.",
  },
  {
    rule: "Art26",
    provision: "AIA-Art85",
    reason: "People may complain to the market surveillance authority.",
  },
  {
    rule: "Art26",
    provision: "AIA-Art73",
    reason: "Where the provider cannot be reached, Article 73 applies.",
  },
  {
    rule: "Art86",
    provision: "AIA-Art85",
    reason: "Names the right to complain that goes with the explanation.",
  },
  {
    rule: "Art86",
    provision: "AIA-AnnexIII",
    reason: "Names the areas whose decisions the right covers.",
  },
  {
    rule: "Art55",
    provision: "AIA-Art52",
    reason:
      "The procedure for telling the Commission that a model reaches the systemic-risk threshold.",
  },
  {
    rule: "Art43",
    provision: "AIA-Art47",
    reason: "Names the written declaration the Act requires.",
  },
  {
    rule: "Art18",
    provision: "AIA-Art47",
    reason: "Names the written declaration the Act requires, one of the papers to keep.",
  },
  {
    rule: "Art18",
    provision: "AIA-Art17",
    reason: "The quality system papers are among the documents to keep.",
  },
  {
    rule: "Art18",
    provision: "AIA-Art11",
    reason: "The technical documentation is among the documents to keep.",
  },
  {
    rule: "Art16",
    provision: "AIA-Art17",
    reason: "Duty (c) of Article 16 is the quality system.",
  },
  {
    rule: "Art16",
    provision: "AIA-Art18",
    reason: "Duty (d) of Article 16 is keeping the documentation.",
  },
  {
    rule: "Art16",
    provision: "AIA-Art43",
    reason: "Duty (f) of Article 16 is the assessment procedure.",
  },
  { rule: "Art16", provision: "AIA-Art49", reason: "Duty (i) of Article 16 is registration." },
  {
    rule: "Art20",
    provision: "AIA-Art73",
    reason: "A serious incident also goes to the authority under Article 73.",
  },
  {
    rule: "Art73",
    provision: "AIA-Art26",
    reason: "A deployer tells the provider first, then others (Article 26(5)).",
  },
  {
    rule: "Art22",
    provision: "AIA-Art47",
    reason: "Names the written declaration the Act requires.",
  },
  {
    rule: "Art4",
    provision: "AIA-Art50-1",
    reason: "Names the notice a person talking to a tool is owed, the first literacy example.",
  },
];

const ban = (id: string): GuidanceEntry => ({
  steps: [
    [
      "Stop: do not place the tool on the market, put it into service or use it until a lawyer has checked whether this ban reaches it.",
      id,
    ],
    [
      "Write down what the tool does, on whom, and for what, in plain words, so the lawyer can read it against the text of the ban.",
      id,
    ],
    [
      id === "AIA-Art5-1-ba" || id === "AIA-Art5-1-bb"
        ? "Ask the lawyer how this ban reads for your case. The Commission’s guidelines in the knowledge base cover it only in a draft addendum, which is guidance, not law."
        : "Ask the lawyer how the Commission’s guidelines on banned practices read for your case; they are guidance, not law.",
      "EC-GPP-2025",
    ],
    [
      "If the lawyer says it is banned, the highest fine ceiling in the Act applies to it (Article 99); decide with the lawyer what to do next.",
      "AIA-Art99",
    ],
  ],
  prepare: [
    ["A written description of the tool’s purpose, its inputs and its outputs.", id],
    ["A list of where it is used and on whom.", id],
  ],
  askVendor: [
    [
      "Ask the vendor in writing whether the tool does what this ban describes, and for its own description of the tool’s purpose.",
      id,
    ],
  ],
});

export const GUIDANCE: Readonly<Record<FullRuleId, GuidanceEntry>> = {
  "2-scope": {
    steps: [
      [
        "Write down that the AI Act reaches this tool, with today’s date, and keep this report with the note.",
        "AIA-Art2",
      ],
      [
        "Keep a one-line reason why the tool counts as an AI system under the definition.",
        "AIA-Art3-1",
      ],
    ],
    prepare: [["This report, dated.", "AIA-Art2"]],
    askVendor: [
      ["Ask the vendor how it describes the tool and what it is meant for.", "AIA-Art3-1"],
    ],
  },
  "5-1-a": ban("AIA-Art5-1-a"),
  "5-1-b": ban("AIA-Art5-1-b"),
  "5-1-ba": ban("AIA-Art5-1-ba"),
  "5-1-bb": ban("AIA-Art5-1-bb"),
  "5-1-c": ban("AIA-Art5-1-c"),
  "5-1-d": ban("AIA-Art5-1-d"),
  "5-1-e": ban("AIA-Art5-1-e"),
  "5-1-f": ban("AIA-Art5-1-f"),
  "5-1-g": ban("AIA-Art5-1-g"),
  "5-1-h": ban("AIA-Art5-1-h"),
  "25-1": {
    steps: [
      [
        "List the changes you made to the tool: its name or brand, how it works, or the purpose you use it for.",
        "AIA-Art25",
      ],
      [
        "Ask a lawyer whether the change makes you the provider of the tool (Article 25).",
        "AIA-Art25",
      ],
      [
        "Decide whether to keep the change and take on the provider duties, or to undo it. Write down the decision, who took it and when.",
        "AIA-Art25",
      ],
    ],
    prepare: [
      ["The tool’s original intended purpose, from the vendor’s papers.", "AIA-Art3-12"],
      ["A description of what you changed and when.", "AIA-Art3-23"],
    ],
    askVendor: [
      [
        "Ask the vendor whether, in its view, your change is a substantial modification or a new purpose.",
        "AIA-Art3-23",
      ],
    ],
  },
  "6-2": {
    steps: [
      [
        "Add the tool to your list of AI tools, marked as high-risk, with its intended purpose in one sentence.",
        "AIA-Art6-2",
      ],
      ["Note which Annex III area it falls under; if it could fit two, note both.", "AIA-AnnexIII"],
      [
        "Ask a lawyer to confirm the area and the date the high-risk duties reach you (the report’s deadlines show it).",
        "AIA-Art6-2",
      ],
    ],
    prepare: [
      ["A description of how and on whom the tool is used.", "AIA-Art6-2"],
      ["The vendor’s statement of the tool’s purpose.", "AIA-Art6-2"],
    ],
    askVendor: [
      [
        "Ask the vendor in writing for the tool’s intended purpose and whether it treats the tool as high-risk.",
        "AIA-Art6-2",
      ],
    ],
  },
  "6-3": {
    steps: [
      [
        "Write down why the tool poses no significant risk of harm to health, safety or fundamental rights, and which condition in Article 6(3) it meets.",
        "AIA-Art6-3",
      ],
      [
        "Check that the tool does not profile people: a tool that profiles natural persons stays high-risk.",
        "AIA-Art6-3",
      ],
      ["Ask a lawyer to read the reasoning before you rely on it.", "AIA-Art6-3"],
    ],
    prepare: [
      ["A description of exactly what the tool does with its input.", "AIA-Art6-3"],
      ["The Commission’s draft guidelines on high-risk classification (guidance).", "EC-GHRD-2026"],
    ],
    askVendor: [
      [
        "Ask any supplier of a part of the tool for the facts you need to write the assessment.",
        "AIA-Art6-3",
      ],
    ],
  },
  "6-4": {
    steps: [
      [
        "Write down the assessment that led you to treat the tool as not high-risk, before it is placed on the market or put into service.",
        "AIA-Art6-4",
      ],
      [
        "Register yourself and the tool in the EU database, as the Act requires for a tool you have assessed as not high-risk.",
        "AIA-Art49",
      ],
      ["Give the assessment to the national authority if it asks.", "AIA-Art6-4"],
    ],
    prepare: [
      ["The assessment and its reasoning.", "AIA-Art6-4"],
      ["The information that Annex VIII lists for the entry.", "AIA-AnnexVIII"],
    ],
    askVendor: [],
    noVendorAsk:
      "You are the provider: the assessment is yours. What you need from suppliers of parts is covered under the supplier agreements.",
  },
  "50-1": {
    steps: [
      [
        "The Act requires that the tool is designed so that people who talk to it are told they are dealing with an AI system. Design the first screen, greeting or message to say so.",
        "AIA-Art50-1",
      ],
      [
        "Show it clearly and distinguishably, at the latest at the first interaction, and make it accessible (for example to a screen reader).",
        "AIA-Art50-5",
      ],
      [
        "Where you think it is obvious to a reasonably well-informed, observant and circumspect person that this is an AI system, write down why.",
        "AIA-Art50-1",
      ],
      ["Test the notice on a phone and with a screen reader.", "AIA-Art50-5"],
    ],
    prepare: [
      ["The wording of the notice (see the template).", "AIA-Art50-1"],
      [
        "A list of every place a person comes into contact with the tool: chat, voice, email, app.",
        "AIA-Art50-1",
      ],
    ],
    askVendor: [
      [
        "If you build on a platform or model from a supplier, ask whether it can show an AI notice that you configure.",
        "AIA-Art50-1",
      ],
    ],
  },
  "50-2": {
    steps: [
      [
        "The Act requires that what the tool generates (audio, image, video or text) is marked in a machine-readable way and can be detected as artificially generated. Choose how you mark each kind of output.",
        "AIA-Art50-2",
      ],
      [
        "Check that the marking is effective, interoperable, robust and reliable as far as technically feasible, and test it on each kind of output.",
        "AIA-Art50-2",
      ],
      [
        "Check the codes of practice on marking and labelling, and use them where they fit.",
        "AIA-Art50-7",
      ],
      [
        "If the tool was on the market before the Act’s date for this duty, read Article 111(4) for the date your marking is due.",
        "AIA-Art111-4",
      ],
    ],
    prepare: [
      ["A list of every kind of output the tool generates.", "AIA-Art50-2"],
      ["Notes on how the marking is built in and how it was tested.", "AIA-Art50-2"],
    ],
    askVendor: [
      [
        "Ask the supplier of the model you build on whether its output already carries a mark you can rely on.",
        "AIA-Art50-2",
      ],
    ],
  },
  "50-3": {
    steps: [
      [
        "First ask a lawyer whether the use is allowed at all: inferring emotions at work or in education is banned in most cases.",
        "AIA-Art5-1-f",
      ],
      [
        "The Act requires that you inform the people exposed to the tool that it is in operation. Write the notice and show it clearly, at the latest when they are first exposed.",
        "AIA-Art50-3",
      ],
      [
        "Handle the personal data under data protection law; ask your data protection lead to read the notice.",
        "AIA-Art50-3",
      ],
    ],
    prepare: [
      ["The notice text (see the template).", "AIA-Art50-3"],
      ["A list of the people who are exposed to the tool, and where.", "AIA-Art50-5"],
    ],
    askVendor: [
      ["Ask the vendor what the tool reads from people and what it infers from it.", "AIA-Art3-39"],
    ],
  },
  "50-4a": {
    steps: [
      [
        "The Act requires that you disclose that image, audio or video content that is a deep fake was artificially generated or manipulated. Add the label next to each such item.",
        "AIA-Art50-4",
      ],
      [
        "For an evidently artistic, creative, satirical or fictional work, the disclosure may be limited to a mention that does not get in the way of enjoying the work.",
        "AIA-Art50-4",
      ],
      [
        "Show the label clearly, at the latest the first time a person sees or hears the content.",
        "AIA-Art50-5",
      ],
      ["Check the codes of practice on labelling and use them where they fit.", "AIA-Art50-7"],
    ],
    prepare: [
      ["A list of the generated or altered images, audio and video you publish.", "AIA-Art3-60"],
      ["The label wording (see the template).", "AIA-Art50-4"],
    ],
    askVendor: [
      [
        "Ask the vendor whether the tool can add a label or a mark to its output, and how.",
        "AIA-Art50-7",
      ],
    ],
  },
  "50-4b": {
    steps: [
      [
        "The Act requires that you disclose that text you publish to inform the public on matters of public interest was artificially generated or manipulated. Add the label to each such text.",
        "AIA-Art50-4",
      ],
      [
        "No label is required where a person has reviewed the text or an editor controls it, and a named person or organisation holds editorial responsibility. If you rely on this, write down who and keep a record of the review.",
        "AIA-Art50-4",
      ],
      ["Show the label clearly, at the latest when a reader first sees the text.", "AIA-Art50-5"],
    ],
    prepare: [
      ["A list of the texts you publish that the tool helped to write.", "AIA-Art50-4"],
      ["The name of the person or organisation who holds editorial responsibility.", "AIA-Art50-4"],
    ],
    askVendor: [
      ["Ask the vendor whether it can mark text that the tool generated.", "AIA-Art50-7"],
    ],
  },
  Art4: {
    steps: [
      [
        "List who uses the tool or deals with it for you: staff, and others such as contractors or agencies.",
        "AIA-Art4",
      ],
      [
        "For each group decide what they need to know, given what they already know, where the tool is used and on whom.",
        "AIA-Art4",
      ],
      ["Run the training or briefing and keep a record of who took part and when.", "AIA-Art4"],
      ["Read the Commission’s questions and answers on AI literacy (guidance).", "EC-AILQA-2026"],
      [
        "Note that the Act asks for measures that support literacy, not for a set level, a pass mark or a diploma for any person.",
        "AIA-Art4",
      ],
    ],
    prepare: [
      ["The list of tools and of the people who work with each.", "AIA-Art4"],
      ["The literacy plan (see the template).", "AIA-Art4"],
    ],
    askVendor: [
      ["Ask the vendor for training material or a briefing on how to use the tool.", "AIA-Art4"],
    ],
  },
  Art9: {
    steps: [
      [
        "Set up risk management as a process you run through the whole life of the tool, and name its owner.",
        "AIA-Art9",
      ],
      [
        "List the risks to health, safety and fundamental rights that the tool can pose when used as intended and when misused in a way you can foresee.",
        "AIA-Art9",
      ],
      ["Choose measures for each risk and test the tool to find the ones that work.", "AIA-Art9"],
      ["Review the file on a schedule and after any incident or change.", "AIA-Art9"],
    ],
    prepare: [
      ["The tool’s intended purpose in writing.", "AIA-Art9"],
      ["Your test plan and test results.", "AIA-Art9"],
    ],
    askVendor: [
      ["Ask each supplier of a model or component for the risks it knows of.", "AIA-Art9"],
    ],
  },
  Art10: {
    steps: [
      [
        "Write down, for each data set used to train, validate or test the tool, where it came from, how it was collected and how it was prepared.",
        "AIA-Art10",
      ],
      [
        "Check that the data is relevant and representative for the purpose and as free of errors as possible, then examine it for bias that could harm people or lead to discrimination.",
        "AIA-Art10",
      ],
      ["Fix what you find, or record why you did not.", "AIA-Art10"],
      [
        "Before using special categories of personal data to detect and correct bias, ask a lawyer: the Act sets conditions.",
        "AIA-Art4a",
      ],
    ],
    prepare: [
      ["An inventory of the data sets (see the template).", "AIA-Art10"],
      ["Notes on the bias checks and what you did about them.", "AIA-Art10"],
    ],
    askVendor: [
      [
        "Ask the supplier of any pre-trained model or data set for its description and its known gaps.",
        "AIA-Art10",
      ],
    ],
  },
  Art11: {
    steps: [
      [
        "Draw up the technical documentation before the tool is placed on the market or put into service, and keep it up to date.",
        "AIA-Art11",
      ],
      ["Use the headings of Annex IV as the outline.", "AIA-AnnexIV"],
      [
        "Small and medium-sized businesses and start-ups may give some elements in a simplified way, using the simplified form the Commission sets; ask a lawyer what that covers for you.",
        "AIA-Art11",
      ],
    ],
    prepare: [
      ["Design notes, data records, test reports and the risk file.", "AIA-Art11"],
      ["The documentation outline (see the template).", "AIA-AnnexIV"],
    ],
    askVendor: [
      ["Ask each supplier for the documents that describe its part of the tool.", "AIA-AnnexIV"],
    ],
  },
  Art12: {
    steps: [
      [
        "Build the tool so that it records events (logs) automatically over its whole life.",
        "AIA-Art12",
      ],
      [
        "Choose what to record so that you can spot situations that may present a risk or lead to a substantial modification, support monitoring after sale, and support the deployer’s monitoring.",
        "AIA-Art12",
      ],
      [
        "Where the tool is a remote biometric identification system under Annex III point 1(a), the Act sets a minimum list of what the logs record: read it and follow it.",
        "AIA-Art12",
      ],
    ],
    prepare: [
      ["A list of the events the tool should record.", "AIA-Art12"],
      ["The logs policy (see the template).", "AIA-Art12"],
    ],
    askVendor: [
      [
        "Ask the platform or model supplier what it logs and for how long it keeps its logs.",
        "AIA-Art12",
      ],
    ],
  },
  Art13: {
    steps: [
      [
        "Write instructions for use in a digital form or otherwise: concise, complete, correct and clear.",
        "AIA-Art13",
      ],
      [
        "Include at least your name and contact details (and your authorised representative’s), the tool’s purpose, its accuracy, robustness and cybersecurity and what can lower them, and known risks.",
        "AIA-Art13",
      ],
      [
        "Add the human oversight measures, the computing needs, the expected lifetime and how to collect and read the logs.",
        "AIA-Art13",
      ],
      [
        "One way to check: ask someone outside your team to read it and tell you what is unclear.",
        "AIA-Art13",
      ],
    ],
    prepare: [
      ["The template for instructions for use.", "AIA-Art13"],
      ["Test results and the risk file, for the accuracy and risk sections.", "AIA-Art13"],
    ],
    askVendor: [
      [
        "Ask each supplier for the information you need about its part, to write the matching sections.",
        "AIA-Art13",
      ],
    ],
  },
  Art14: {
    steps: [
      [
        "Design the tool so that people can oversee it while it is in use, with the right interface tools.",
        "AIA-Art14",
      ],
      [
        "Decide which oversight measures you build in and which the deployer must put in place, and fit them to the risks, the level of autonomy and the context.",
        "AIA-Art14",
      ],
      [
        "Give the person who oversees the tool the means to understand its capacities and limits, notice odd behaviour, stay aware of over-reliance, read the output, decide not to use it or override it, and stop it.",
        "AIA-Art14",
      ],
      ["State these measures in the instructions for use.", "AIA-Art14"],
      [
        "If the tool is a remote biometric identification system listed in Annex III point 1(a), the Act allows no action or decision on a match unless at least two natural persons with the needed competence have verified and confirmed it, with an exception for law enforcement, migration, border control and asylum where the law finds it disproportionate. Ask a lawyer whether this reaches you.",
        "AIA-Art14",
      ],
    ],
    prepare: [
      ["The oversight procedure (see the template, part A).", "AIA-Art14"],
      ["A description of what the person sees and can do on the screen.", "AIA-Art14"],
    ],
    askVendor: [
      [
        "Ask the supplier of any interface or model component what controls it provides to a person who oversees the tool.",
        "AIA-Art14",
      ],
    ],
  },
  Art15: {
    steps: [
      [
        "Choose accuracy measures that suit the purpose and test the tool against them.",
        "AIA-Art15",
      ],
      [
        "Test how the tool behaves with errors and inconsistencies, and how it stands up to attacks that are relevant to it.",
        "AIA-Art15",
      ],
      ["State the accuracy levels and the measures in the instructions for use.", "AIA-Art15"],
      ["Check which harmonised standards may apply.", "AIA-Art40"],
    ],
    prepare: [
      ["Your test results with the dates.", "AIA-Art15"],
      ["The list of standards you looked at and what you did with each.", "AIA-Art40"],
    ],
    askVendor: [
      [
        "Ask the supplier of a model or component for its own accuracy and security test results.",
        "AIA-Art15",
      ],
    ],
  },
  Art16: {
    steps: [
      [
        "Read Article 16 line by line and write next to each point which rule in this report, or which person, covers it.",
        "AIA-Art16",
      ],
      [
        "Put your name and the address where you can be reached on the tool, or on its packaging or papers.",
        "AIA-Art16",
      ],
      [
        "Read what Article 16 says about accessibility requirements for the tool, and note who checks them.",
        "AIA-Art16",
      ],
      [
        "If you are established outside the EU, appoint an authorised representative before the tool is made available there.",
        "AIA-Art22",
      ],
    ],
    prepare: [
      ["A table of the points of Article 16 and the owner of each.", "AIA-Art16"],
      ["The quality system and documentation plans.", "AIA-Art17"],
    ],
    askVendor: [
      ["Ask each supplier which of these points it covers for you in its own papers.", "AIA-Art16"],
    ],
  },
  Art17: {
    steps: [
      [
        "Write policies, procedures and instructions for your quality management system.",
        "AIA-Art17",
      ],
      [
        "Cover at least the aspects Article 17 lists: strategy for keeping to the Act, design and development controls, testing, data management, risk management, monitoring after sale, incident reporting, communication with authorities, record keeping and accountability.",
        "AIA-Art17",
      ],
      [
        "Fit it to the size of your organisation. SMEs, including start-ups, may follow some elements in a simplified way if they have no partner or linked enterprises; ask a lawyer whether that covers you.",
        "AIA-Art63",
      ],
    ],
    prepare: [
      ["The quality system outline (see the template).", "AIA-Art17"],
      ["The risk file, data records and monitoring plan it points to.", "AIA-Art17"],
    ],
    askVendor: [
      ["Ask each supplier how its own quality system covers what it gives you.", "AIA-Art17"],
    ],
  },
  "25-4": {
    steps: [
      [
        "List each supplier of a model, tool, service or component that goes into your high-risk tool.",
        "AIA-Art25",
      ],
      [
        "Agree in writing with each supplier what information, technical access and other help it gives you, so that you can keep to your own duties.",
        "AIA-Art25",
      ],
      [
        "Ask a lawyer to read each agreement; the Act has an exception for some free and open-source tools.",
        "AIA-Art25",
      ],
      [
        "Note that an email asking for information does not replace the written agreement the Act requires.",
        "AIA-Art25",
      ],
    ],
    prepare: [
      ["The supplier list, with what each one provides.", "AIA-Art25"],
      [
        "The documents you need from each, taken from the provider duties in this report.",
        "AIA-Art3-3",
      ],
    ],
    askVendor: [
      ["Ask each supplier what information and access it will give you in writing.", "AIA-Art25"],
    ],
  },
  Art18: {
    steps: [
      [
        "Keep the technical documentation, the quality system papers, the written declaration the Act requires and any decisions of a notified body for 10 years after the tool is placed on the market or put into service, at the disposal of the authorities.",
        "AIA-Art18",
      ],
      [
        "Keep the logs the tool generates, to the extent they are under your control, for the period the Act sets (at least six months).",
        "AIA-Art19",
      ],
      [
        "Write down where each paper is kept, who may open it, and who finds it when an authority asks.",
        "AIA-Art18",
      ],
    ],
    prepare: [
      ["A list of what is kept, where and for how long.", "AIA-Art18"],
      ["The logs policy (see the template).", "AIA-Art19"],
    ],
    askVendor: [
      [
        "Ask each supplier how long it keeps its own documents and whether it will give you a copy if an authority asks.",
        "AIA-Art18",
      ],
    ],
  },
  Art20: {
    steps: [
      [
        "Write a procedure for when you think the tool does not keep to the Act: take the corrective action, and where needed disable, withdraw or recall it, immediately.",
        "AIA-Art20",
      ],
      [
        "Name who tells the distributors, deployers, the authorised representative and importers.",
        "AIA-Art20",
      ],
      [
        "Where the tool presents a risk, investigate the cause, with the deployer who reported it where there is one, and inform the market surveillance authorities.",
        "AIA-Art20",
      ],
      [
        "Answer an authority’s reasoned request for information and documents, and give it access to the logs.",
        "AIA-Art21",
      ],
    ],
    prepare: [
      ["The corrective action procedure and the contact list.", "AIA-Art20"],
      ["The incident log (see the template).", "AIA-Art73"],
    ],
    askVendor: [
      [
        "Ask each supplier how it will tell you if it learns that a part it supplied has a defect.",
        "AIA-Art20",
      ],
    ],
  },
  Art43: {
    steps: [
      [
        "Ask a lawyer which assessment procedure the Act sets for your tool: your own internal control or one that involves a notified body.",
        "AIA-Art43",
      ],
      [
        "Carry the procedure out before the tool is placed on the market or put into service.",
        "AIA-Art43",
      ],
      [
        "Draw up the written declaration the Act requires; Annex V lists what it contains.",
        "AIA-AnnexV",
      ],
      ["Put on the marking the Act requires, in the way Article 48 sets.", "AIA-Art48"],
      ["Check the harmonised standards and common specifications that may apply.", "AIA-Art40"],
    ],
    prepare: [
      ["The technical documentation and the quality system papers.", "AIA-Art43"],
      ["The test results.", "AIA-Art43"],
    ],
    askVendor: [
      ["If a notified body is involved, ask it what it needs from you and when.", "AIA-Art43"],
    ],
  },
  Art72: {
    steps: [
      [
        "Set up a system that collects, documents and analyses data on how the tool performs through its life, in proportion to its risks.",
        "AIA-Art72",
      ],
      [
        "Base it on a written plan that is part of the technical documentation. The Commission is to publish a template for the plan; use it when it exists.",
        "AIA-Art72",
      ],
      ["Where relevant, include how the tool interacts with other AI systems.", "AIA-Art72"],
      ["Agree with deployers how they pass back what they see.", "AIA-Art72"],
    ],
    prepare: [
      ["The monitoring plan (see the template).", "AIA-Art72"],
      ["The risk file thresholds the plan measures against.", "AIA-Art72"],
    ],
    askVendor: [
      ["Ask each supplier what performance data it can give you after sale.", "AIA-Art72"],
    ],
  },
  Art73: {
    steps: [
      [
        "Agree who in the company reports a serious incident to the market surveillance authority of the country where it happened, and who stands in when they are away.",
        "AIA-Art73",
      ],
      [
        "Ask a lawyer at once, for each case, whether it is a serious incident and which time limit applies. The Act sets a limit counted from becoming aware, with shorter ones for some cases.",
        "AIA-Art73",
      ],
      [
        "Keep the incident log form to hand (see the template); a first, incomplete report is allowed, followed by a full one.",
        "AIA-Art73",
      ],
      [
        "After a report, investigate, assess the risk and take corrective action; do not change the tool in a way that could affect later evaluation before telling the authority.",
        "AIA-Art73",
      ],
    ],
    prepare: [
      ["The authority’s contact details and the incident log form.", "AIA-Art73"],
      ["A short note for deployers and suppliers saying whom to tell.", "AIA-Art73"],
    ],
    askVendor: [
      [
        "Ask your deployers and suppliers to tell you at once if they learn of an incident.",
        "AIA-Art73",
      ],
    ],
  },
  Art53: {
    steps: [
      [
        "Draw up and keep up to date the model’s technical documentation, including its training and testing process and the results of its evaluation; Annex XI lists the items.",
        "AIA-AnnexXI",
      ],
      [
        "Give downstream providers the information they need to understand the model’s capabilities and limits; Annex XII lists it.",
        "AIA-AnnexXII",
      ],
      ["Put a policy in place to respect Union copyright law.", "AIA-Art53"],
      [
        "Publish a sufficiently detailed summary of the content used to train the model, using the template the AI Office provides.",
        "AIA-Art53",
      ],
      ["Ask a lawyer whether an exception for open-source models applies to you.", "AIA-Art53"],
    ],
    prepare: [
      ["The model’s documentation as Annex XI lists it.", "AIA-AnnexXI"],
      [
        "The Commission’s guidelines for providers of general-purpose AI models (guidance).",
        "EC-GGPAI-2025",
      ],
    ],
    askVendor: [
      [
        "Ask the sources of your training data what they can tell you about copyright and content.",
        "AIA-Art53",
      ],
    ],
  },
  Art55: {
    steps: [
      [
        "Evaluate the model with standardised protocols and tools, including adversarial testing, to find and reduce systemic risks.",
        "AIA-Art55",
      ],
      [
        "Assess and reduce the systemic risks at Union level that may come from the model.",
        "AIA-Art55",
      ],
      [
        "Track and document serious incidents and possible corrective measures, and report them without undue delay to the AI Office and, where relevant, national authorities.",
        "AIA-Art55",
      ],
      [
        "Make sure the model and its physical infrastructure have adequate cybersecurity.",
        "AIA-Art55",
      ],
      [
        "Tell the Commission as the Act sets out when the model reaches the threshold for systemic risk.",
        "AIA-Art52",
      ],
    ],
    prepare: [
      ["Evaluation and adversarial test records.", "AIA-Art55"],
      ["Any code of practice you follow (voluntary).", "AIA-Art56"],
    ],
    askVendor: [
      [
        "Ask your infrastructure supplier what security measures it gives you in writing.",
        "AIA-Art55",
      ],
    ],
  },
  Art22: {
    steps: [
      [
        "Choose an authorised representative established in the EU: a person or firm you can reach.",
        "AIA-Art3-5",
      ],
      ["Appoint it by written mandate before the tool is made available in the EU.", "AIA-Art22"],
      [
        "Check that the mandate lets it do the tasks the Act lists: verify the written declaration the Act requires and the documentation, keep papers at the disposal of authorities for 10 years, give information to an authority on a reasoned request, and cooperate with authorities.",
        "AIA-Art22",
      ],
      ["Give it what it needs to do the work.", "AIA-Art22"],
    ],
    prepare: [
      ["The mandate outline (see the template).", "AIA-Art22"],
      ["The technical documentation and the written declaration the Act requires.", "AIA-Art47"],
    ],
    askVendor: [
      [
        "Ask the firm you would appoint what it needs from you and what its mandate would cover.",
        "AIA-Art22",
      ],
    ],
  },
  Art23: {
    steps: [
      [
        "Before placing the tool on the EU market, check that the provider has carried out the assessment procedure, drawn up the technical documentation and appointed an authorised representative.",
        "AIA-Art23",
      ],
      [
        "Check that the tool bears the marking the Act requires and comes with the written declaration the Act requires and the instructions for use.",
        "AIA-Art23",
      ],
      [
        "Put your name or trade name and your contact address on the tool, on its packaging or in its papers.",
        "AIA-Art23",
      ],
      [
        "Keep a copy of the written declaration the Act requires, the instructions and any papers a notified body issued for the tool, for 10 years.",
        "AIA-Art23",
      ],
      [
        "If you have good reason to think the tool does not keep to the Act, or its papers are falsified, do not place it on the market; if it presents a risk, tell the provider, its representative and the authorities.",
        "AIA-Art23",
      ],
    ],
    prepare: [
      [
        "The provider’s documents: assessment, documentation, declaration, representative.",
        "AIA-Art23",
      ],
      ["Your own name and address text for the tool.", "AIA-Art23"],
    ],
    askVendor: [
      [
        "Ask the provider for the papers above and for its authorised representative’s details.",
        "AIA-Art23",
      ],
    ],
  },
  Art24: {
    steps: [
      [
        "Before making the tool available, check that it bears the marking the Act requires and comes with a copy of the written declaration the Act requires and the instructions for use.",
        "AIA-Art24",
      ],
      [
        "Check that the provider and the importer have done their own part, including putting their name and address on the tool or its papers.",
        "AIA-Art24",
      ],
      [
        "If you think the tool does not keep to the requirements, do not make it available until it does; if it presents a risk, tell the provider or importer.",
        "AIA-Art24",
      ],
      [
        "Make sure storage and transport do not undo the tool’s keeping to the requirements, and take corrective action, withdraw or recall it if you think it falls short.",
        "AIA-Art24",
      ],
      [
        "If the tool presents a risk, immediately tell the provider or importer and the authorities.",
        "AIA-Art24",
      ],
    ],
    prepare: [
      ["The provider’s and importer’s papers.", "AIA-Art24"],
      ["A procedure for passing on a risk and for withdrawing or recalling a tool.", "AIA-Art24"],
    ],
    askVendor: [
      [
        "Ask the provider or importer for a copy of the written declaration the Act requires and the instructions for use.",
        "AIA-Art47",
      ],
    ],
  },
  Art54: {
    steps: [
      ["Choose an authorised representative established in the EU.", "AIA-Art3-5"],
      ["Appoint it by written mandate before the model is placed on the EU market.", "AIA-Art54"],
      [
        "Check that the mandate lets it do the tasks the Act lists for a model provider.",
        "AIA-Art54",
      ],
      [
        "Ask a lawyer whether the exception for some open-source models applies; it needs the model’s parameters, architecture and usage information to be public.",
        "AIA-Art54",
      ],
      [
        "If the model was on the market before the Act’s date, read Article 111(3) for the date your duties start.",
        "AIA-Art111-3",
      ],
    ],
    prepare: [
      ["The mandate outline (see the template).", "AIA-Art54"],
      ["The model documentation the representative will need.", "AIA-Art54"],
    ],
    askVendor: [
      [
        "Ask the firm you would appoint what it needs from you and what its mandate would cover.",
        "AIA-Art54",
      ],
    ],
  },
  Art60: {
    steps: [
      ["Write a real-world testing plan before the test begins.", "AIA-Art60"],
      [
        "Submit the plan to the market surveillance authority, and test only when every condition in Article 60(4) is met: they include the authority’s approval (the Act treats silence after 30 days as approval). Ask a lawyer to check each condition.",
        "AIA-Art60",
      ],
      [
        "Collect the informed consent of each person tested before they take part, after telling them what the Act says they must be told.",
        "AIA-Art61",
      ],
      [
        "If you are established outside the EU, appoint a legal representative in the EU for the test.",
        "AIA-Art60",
      ],
      ["Check what help the Act offers small providers.", "AIA-Art62"],
    ],
    prepare: [
      ["The testing plan and the information for the people tested.", "AIA-Art60"],
      ["The information Annex IX lists for registration.", "AIA-AnnexIX"],
    ],
    askVendor: [],
    noVendorAsk:
      "You run the test: the plan, the registration and the consent are yours. A lawyer drafts them with you.",
  },
  "49-1": {
    steps: [
      [
        "Before placing the tool on the market or putting it into service, register yourself and the tool in the EU database.",
        "AIA-Art49",
      ],
      ["Gather the information the Act lists for the entry.", "AIA-AnnexVIII"],
      [
        "For some areas (law enforcement, migration) the entry is in a non-public section: ask a lawyer whether yours is one.",
        "AIA-Art49",
      ],
    ],
    prepare: [
      ["The information Annex VIII lists.", "AIA-AnnexVIII"],
      ["Your authorised representative’s details, if you have one.", "AIA-Art49"],
    ],
    askVendor: [],
    noVendorAsk: "You are the provider: you register. Suppliers of parts do not.",
  },
  Art26: {
    steps: [
      [
        "Use the tool as the instructions for use say, and take technical and organisational measures to make sure you do.",
        "AIA-Art26",
      ],
      [
        "Assign human oversight to named people who have the competence, training and authority, and the support they need.",
        "AIA-Art26",
      ],
      [
        "To the extent you control the input data, make sure it is relevant and sufficiently representative for the tool’s purpose.",
        "AIA-Art26",
      ],
      [
        "Monitor how the tool operates against the instructions. If you think it may present a risk, tell the provider or distributor and the market surveillance authority without undue delay and suspend use.",
        "AIA-Art26",
      ],
      [
        "If you find a serious incident, immediately tell the provider first, then the importer or distributor and the authorities; if you cannot reach the provider, Article 73 applies as it does to a provider.",
        "AIA-Art73",
      ],
      [
        "Keep the logs the tool generates, to the extent they are under your control, for at least six months unless other law, in particular data protection law, says otherwise.",
        "AIA-Art26",
      ],
      [
        "If you are an employer, tell the workers’ representatives and the affected workers before you use the tool at work.",
        "AIA-Art26",
      ],
      [
        "Tell the people who are subject to decisions taken or helped by the tool that they are subject to its use.",
        "AIA-Art26",
      ],
    ],
    prepare: [
      ["The provider’s instructions for use.", "AIA-Art26"],
      [
        "The oversight procedure, the notice to workers, the logs policy and the incident log (see the templates).",
        "AIA-Art26",
      ],
      ["The names of the people who watch the tool and a record of their training.", "AIA-Art26"],
    ],
    askVendor: [
      [
        "Ask the vendor for the instructions for use, the oversight and training it expects, and whom to tell about a risk or a serious incident.",
        "AIA-Art26",
      ],
    ],
  },
  Art86: {
    steps: [
      ["Decide who answers a request for an explanation, and in what time.", "AIA-Art86"],
      [
        "When a person who is subject to a decision based on the tool’s output asks, give them a clear and meaningful explanation of the role the tool played and the main elements of the decision.",
        "AIA-Art86",
      ],
      [
        "Keep what you need to explain: what the tool output, what a person decided and why.",
        "AIA-Art86",
      ],
      ["Check whether other EU or national law already gives the right or limits it.", "AIA-Art86"],
      ["Tell the person that they can complain to the market surveillance authority.", "AIA-Art85"],
    ],
    prepare: [
      ["The reply template (see the templates).", "AIA-Art86"],
      ["The decision records that the explanation draws on.", "AIA-Art86"],
    ],
    askVendor: [
      [
        "Ask the vendor what it can tell you about how the tool reached a given output.",
        "AIA-Art86",
      ],
    ],
  },
  Art27: {
    steps: [
      [
        "Ask a lawyer whether you must make this assessment; it depends on who you are and on the use.",
        "AIA-Art27",
      ],
      [
        "Before first use, describe your processes, how long and how often the tool is used, who is affected, the specific risks of harm to them, the human oversight, and what you will do if the risks happen, including complaint routes.",
        "AIA-Art27",
      ],
      [
        "Use the provider’s instructions for use as the source for the risks and the oversight.",
        "AIA-Art13",
      ],
      [
        "If you made a data protection impact assessment for the same use, refer to it.",
        "AIA-Art27",
      ],
      [
        "Notify the market surveillance authority of the result by submitting the filled-out template the Act refers to in Article 27(5), which is a form the AI Office develops. The draft in this report is a working outline, not that form.",
        "AIA-Art27",
      ],
    ],
    prepare: [
      ["The assessment template (see the templates).", "AIA-Art27"],
      ["The provider’s instructions for use.", "AIA-Art13"],
    ],
    askVendor: [
      [
        "Ask the vendor for the information you need about the tool’s risks and oversight.",
        "AIA-Art27",
      ],
    ],
  },
  "49-3": {
    steps: [
      [
        "Check with the provider that the tool is registered, and select it in the EU database.",
        "AIA-Art49",
      ],
      [
        "Register your use of the tool in the EU database before you put it into service or use it.",
        "AIA-Art49",
      ],
      [
        "Ask a lawyer whether your tool sits in an area where the entry is non-public or the duty does not apply.",
        "AIA-Art49",
      ],
    ],
    prepare: [
      ["Your organisation’s details.", "AIA-Art49"],
      ["The provider’s registration entry.", "AIA-Art49"],
    ],
    askVendor: [["Ask the vendor for its entry number in the EU database.", "AIA-Art49"]],
  },
};

/** Role variants: where the same rule asks something different of this role than of the provider. */
export const GUIDANCE_VARIANTS: Partial<
  Record<
    FullRuleId,
    { readonly applies: (role: Role | "unknown") => boolean; readonly entry: GuidanceEntry }
  >
> = {
  "6-3": {
    applies: (role) => role !== "provider",
    entry: {
      steps: [
        [
          "Ask the provider for its documented assessment under Article 6(3) that the tool is not high-risk.",
          "AIA-Art6-3",
        ],
        ["Keep the answer with the tool’s entry in your list of AI tools.", "AIA-Art6-3"],
        [
          "If the provider has no such assessment, treat the tool as possibly high-risk and ask a lawyer.",
          "AIA-Art6-3",
        ],
      ],
      prepare: [
        ["The tool’s name, version and the vendor’s contact.", "AIA-Art6-3"],
        ["The vendor’s statement of what the tool is for.", "AIA-Art6-3"],
      ],
      askVendor: [
        [
          "Ask the vendor in writing for its documented assessment that the tool is not high-risk, and for the reasons.",
          "AIA-Art6-3",
        ],
      ],
    },
  },
  "50-1": {
    applies: (role) => role === "deployer",
    entry: {
      steps: [
        [
          "Ask the vendor in writing whether the tool tells people, at the latest at their first interaction, that they are dealing with an AI system. The duty to design this in is the provider’s.",
          "AIA-Art50-1",
        ],
        [
          "Look at the tool yourself as a first-time user and write down what the person is shown.",
          "AIA-Art50-5",
        ],
        [
          "If nothing is shown, ask the vendor when it will be, and ask a lawyer whether you can add a notice in your own screens in the meantime.",
          "AIA-Art50-1",
        ],
      ],
      prepare: [
        [
          "A list of where people come into contact with the tool: chat, voice, email, app.",
          "AIA-Art50-1",
        ],
        ["A note of what the first screen shows today.", "AIA-Art50-5"],
      ],
      askVendor: [
        [
          "Ask the vendor to show you where the tool says that it is an AI system, and in which languages.",
          "AIA-Art50-1",
        ],
      ],
    },
  },
};

/** What the producer lists that this table lacks, and what this table has that the producer lacks. */
export function guidanceGaps(
  ruleIds: readonly string[],
  entries: Readonly<Record<string, GuidanceEntry>>,
) {
  return {
    missing: ruleIds.filter((id) => !(id in entries)),
    stale: Object.keys(entries).filter((id) => !ruleIds.includes(id)),
  };
}

/** The two steps the report adds that are not one rule's duty. */
export const SPECIAL_GUIDANCE: Readonly<
  Record<"lawyer-2027" | "vendor-notice", { entry: GuidanceEntry; owner: string; effort: string }>
> = {
  "lawyer-2027": {
    owner: "Management and a lawyer",
    effort: "days",
    entry: {
      steps: [
        [
          "Write down when the tool was first placed on the market or put into service, and whether its design has changed significantly since.",
          "AIA-Art111-2",
        ],
        [
          "Ask a lawyer whether the Act’s transition rule for high-risk tools already on the market covers you.",
          "AIA-Art111-2",
        ],
        [
          "If it does, the duties listed under this step follow: decide with the lawyer who does what, and by when.",
          "AIA-Art111-2",
        ],
      ],
      prepare: [
        ["The dates of first sale or first use, and a log of changes to the tool.", "AIA-Art111-2"],
        ["This report, to show the lawyer which duties are in question.", "AIA-Art113"],
      ],
      askVendor: [
        [
          "Ask the vendor when the tool was first placed on the market in the EU and whether it has changed its design significantly since.",
          "AIA-Art111-2",
        ],
      ],
    },
  },
  "vendor-notice": {
    owner: "Operations",
    effort: "under an hour",
    entry: GUIDANCE_VARIANTS["50-1"]!.entry,
  },
};

export function guidanceForKey(key: GuideKey, role: Role | "unknown"): Guidance {
  if (key === "lawyer-2027" || key === "vendor-notice") {
    const { entry, owner, effort } = SPECIAL_GUIDANCE[key];
    const size = sizeOfEffort(effort);
    return { ...entry, key, owner, effort, size, sizeLabel: SIZE_LABEL[size] };
  }
  const variant = GUIDANCE_VARIANTS[key];
  const entry = variant?.applies(role) ? variant.entry : GUIDANCE[key];
  const [owner, , effort] = tasksFor(key, role);
  const size = sizeOfEffort(effort);
  return { ...entry, key, owner, effort, size, sizeLabel: SIZE_LABEL[size] };
}

export const guidanceFor = (ruleId: FullRuleId, role: Role | "unknown"): Guidance =>
  guidanceForKey(ruleId, role);
