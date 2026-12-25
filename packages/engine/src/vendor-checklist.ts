// The vendor checklist (D5 item 9, T-053): per rule, the questions a business that uses someone
// else's tool puts to that tool's vendor. The customer answers each Full, Partial or None, in
// their own words and for their own records. Nothing here adds answers up or scores them.
import type { FullRuleId } from "./full/rules";
import type { ChecklistAnswer, ChecklistAnswerMap, ChecklistStorePort } from "./ports";

export const CHECKLIST_ANSWERS: readonly ChecklistAnswer[] = ["full", "partial", "none"];
export const ANSWER_LABEL: Readonly<Record<ChecklistAnswer, string>> = {
  full: "Full",
  partial: "Partial",
  none: "None",
};
/** What each answer means: what the customer has seen, never a finding about the vendor. */
export const ANSWER_MEANING: Readonly<Record<ChecklistAnswer, string>> = {
  full: "I have seen documents that cover this",
  partial: "I have seen some",
  none: "I have seen nothing",
};
export const ANSWER_NOTE =
  "These are your own answers. We have not checked them. They change no verdict.";

/** One question, and the knowledge-base provision it comes from. */
type Item = readonly [question: string, provisionId: string];
export type ChecklistPlan = { readonly items: readonly Item[] } | { readonly none: string };

export interface ChecklistItem {
  /** `<ruleId>:<n>`, n counted from 1. Renumbering an item drops the answer saved for it. */
  readonly id: string;
  readonly text: string;
  readonly source: string;
}

/** Why a rule has no checklist: it asks nothing of a vendor. */
const OWN = "Your own duty or decision: nothing to ask a vendor, see the steps for this rule.";
const BAN =
  "A banned practice: the question is whether the tool does it at all, asked in the steps.";
const GPAI =
  "A duty of the model’s own provider: the report asks a business that only uses a tool no question about it yet, so there is nothing to answer here.";
const PROVIDER =
  "A provider duty with nothing a vendor can show you beyond the other items on this list.";

export const CHECKLIST: Readonly<Record<FullRuleId, ChecklistPlan>> = {
  "2-scope": { none: "A finding about the tool, not a duty: nothing to ask a vendor." },
  "5-1-a": { none: BAN },
  "5-1-b": { none: BAN },
  "5-1-ba": { none: BAN },
  "5-1-bb": { none: BAN },
  "5-1-c": { none: BAN },
  "5-1-d": { none: BAN },
  "5-1-e": { none: BAN },
  "5-1-f": { none: BAN },
  "5-1-g": { none: BAN },
  "5-1-h": { none: BAN },
  "25-1": { none: OWN },
  "6-2": {
    items: [
      ["Can the vendor show you in writing the purpose it built the tool for?", "AIA-Art6-2"],
      [
        "Can the vendor show you whether it treats the tool as high-risk, and under which Annex III area?",
        "AIA-Art6-2",
      ],
    ],
  },
  "6-3": {
    items: [
      [
        "Can the vendor show you its written assessment that the tool is not high-risk, if it says that it is not?",
        "AIA-Art6-3",
      ],
    ],
  },
  "6-4": { none: PROVIDER },
  "50-1": {
    items: [
      [
        "Can the vendor show you where the tool tells people, at the latest at their first interaction, that they are dealing with an AI system?",
        "AIA-Art50-1",
      ],
      [
        "Can the vendor show you that this notice is clear, distinguishable and accessible, for example to a screen reader?",
        "AIA-Art50-5",
      ],
    ],
  },
  "50-2": {
    items: [
      [
        "Can the vendor show you how the tool marks what it generates, in a machine-readable way that can be detected?",
        "AIA-Art50-2",
      ],
      [
        "Can the vendor show you which kinds of output the marking covers and which it does not?",
        "AIA-Art50-2",
      ],
    ],
  },
  "50-3": {
    items: [
      [
        "Can the vendor show you what the tool reads from people, such as emotions or the group they belong to, so that you can tell them it is in operation?",
        "AIA-Art50-3",
      ],
    ],
  },
  "50-4a": { none: OWN },
  "50-4b": { none: OWN },
  Art4: { none: OWN },
  Art9: {
    items: [
      [
        "Can the vendor show you its risk management system for the tool and how often it reviews it?",
        "AIA-Art9",
      ],
      [
        "Can the vendor show you the risks that remain after its measures, as the instructions for use state them?",
        "AIA-Art9",
      ],
    ],
  },
  Art10: {
    items: [
      [
        "Can the vendor show you a description of the data used to train, validate and test the tool, and how it checked that data for bias?",
        "AIA-Art10",
      ],
      [
        "Can the vendor show you which groups and settings that data covers, and which it does not?",
        "AIA-Art10",
      ],
    ],
  },
  Art11: {
    items: [
      [
        "Can the vendor show you that technical documentation for the tool exists, and how to ask for the part you need?",
        "AIA-Art11",
      ],
      [
        "Can the vendor show you that this documentation covers the tool’s design, its data and how it was tested?",
        "AIA-AnnexIV",
      ],
    ],
  },
  Art12: {
    items: [
      [
        "Can the vendor show you that the tool records events (logs) automatically over its life?",
        "AIA-Art12",
      ],
      [
        "Can the vendor show you how you reach the logs that are under your control, and how long it keeps its own copy?",
        "AIA-Art12",
      ],
    ],
  },
  Art13: {
    items: [
      [
        "Can the vendor show you the instructions for use, with its name and contact details?",
        "AIA-Art13",
      ],
      [
        "Can the vendor show you where the instructions state the tool’s purpose, its accuracy and its known limits?",
        "AIA-Art13",
      ],
      [
        "Can the vendor show you where the instructions say what human oversight you must put in place?",
        "AIA-Art13",
      ],
    ],
  },
  Art14: {
    items: [
      [
        "Can the vendor show you how a person watches the tool, reads its output and overrides it?",
        "AIA-Art14",
      ],
      ["Can the vendor show you how to stop the tool or bring it to a safe halt?", "AIA-Art14"],
    ],
  },
  Art15: {
    items: [
      [
        "Can the vendor show you the accuracy figures it states and how it tested them?",
        "AIA-Art15",
      ],
      [
        "Can the vendor show you how the tool is protected against errors and attacks?",
        "AIA-Art15",
      ],
    ],
  },
  Art16: { none: PROVIDER },
  Art17: {
    items: [
      ["Can the vendor show you a description of its quality management system?", "AIA-Art17"],
    ],
  },
  "25-4": { none: PROVIDER },
  Art18: {
    items: [
      [
        "Can the vendor show you which documents it keeps about the tool, and for how long?",
        "AIA-Art18",
      ],
    ],
  },
  Art20: {
    items: [
      [
        "Can the vendor show you how it will tell you if the tool has to be corrected, withdrawn or recalled?",
        "AIA-Art20",
      ],
    ],
  },
  Art22: {
    items: [
      [
        "If the vendor is outside the EU, can it show you the name and address of its authorised representative in the EU?",
        "AIA-Art22",
      ],
    ],
  },
  Art23: {
    items: [
      [
        "Can the vendor show you which business placed the tool on the EU market, with its name and address on the tool, its packaging or its papers?",
        "AIA-Art23",
      ],
      [
        "Can the vendor show you the written declaration the Act requires and the marking the Act requires?",
        "AIA-Art23",
      ],
      ["Can the vendor show you the instructions for use?", "AIA-Art23"],
    ],
  },
  Art24: {
    items: [
      [
        "Can the vendor show you the marking the Act requires and the written declaration the Act requires?",
        "AIA-Art24",
      ],
      [
        "Can the vendor show you the instructions for use, and the name of the provider and of the importer?",
        "AIA-Art24",
      ],
    ],
  },
  Art26: {
    items: [
      [
        "Can the vendor show you the instructions for use, and where they say how to use the tool for its purpose?",
        "AIA-Art26",
      ],
      [
        "Can the vendor show you what oversight and training the people who watch the tool need?",
        "AIA-Art26",
      ],
      ["Can the vendor show you whom to tell about a risk or a serious incident?", "AIA-Art26"],
      [
        "Can the vendor show you how you keep the logs the tool generates for at least six months?",
        "AIA-Art26",
      ],
    ],
  },
  Art27: {
    items: [
      [
        "Can the vendor show you the information about the tool that you need for the impact assessment on fundamental rights?",
        "AIA-Art27",
      ],
    ],
  },
  Art43: {
    items: [
      [
        "Can the vendor show you which assessment procedure the Act sets for the tool and that it was carried out?",
        "AIA-Art43",
      ],
      ["Can the vendor show you the written declaration the Act requires?", "AIA-Art43"],
    ],
  },
  Art53: { none: GPAI },
  Art54: { none: GPAI },
  Art55: { none: GPAI },
  Art60: {
    none: "A provider’s decision about its own tests: nothing for a deployer to ask a vendor.",
  },
  Art72: {
    items: [
      [
        "Can the vendor show you how it monitors the tool after sale, and how you pass on what you see?",
        "AIA-Art72",
      ],
    ],
  },
  Art73: {
    items: [
      [
        "Can the vendor show you whom you call, and how it reports a serious incident to the authority?",
        "AIA-Art73",
      ],
      [
        "Can the vendor show you that it will help you give an authority what it asks for after an incident?",
        "AIA-Art73",
      ],
    ],
  },
  Art86: { none: OWN },
  "49-1": {
    items: [["Can the vendor show you its entry for the tool in the EU database?", "AIA-Art49"]],
  },
  "49-3": { none: OWN },
};

export function checklistItems(ruleId: FullRuleId): readonly ChecklistItem[] {
  const plan = CHECKLIST[ruleId];
  if (!("items" in plan)) return [];
  return plan.items.map(([text, source], i) => ({ id: `${ruleId}:${i + 1}`, text, source }));
}

/** Every item id there is: the only ids an answer can be kept for. */
function knownItemIds(): ReadonlySet<string> {
  return new Set(
    (Object.keys(CHECKLIST) as FullRuleId[]).flatMap((id) => checklistItems(id).map((i) => i.id)),
  );
}

/** Keeps known items with a known answer and drops everything else: stored or posted text is not trusted. */
export function parseChecklistAnswers(value: unknown): ChecklistAnswerMap {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  const known = knownItemIds();
  const out: Record<string, ChecklistAnswer> = {};
  for (const [id, answer] of Object.entries(value)) {
    if (known.has(id) && (CHECKLIST_ANSWERS as readonly unknown[]).includes(answer)) {
      out[id] = answer as ChecklistAnswer;
    }
  }
  return out;
}

/** What the producer lists that the table lacks, what the table has that the producer lacks, and bare exclusions. */
export function checklistGaps(
  ruleIds: readonly string[],
  plans: Readonly<Record<string, ChecklistPlan>>,
) {
  return {
    missing: ruleIds.filter((id) => !(id in plans)),
    stale: Object.keys(plans).filter((id) => !ruleIds.includes(id)),
    unreasoned: Object.entries(plans)
      .filter(([, plan]) => "none" in plan && plan.none.trim().length < 20)
      .map(([id]) => id),
  };
}

export function createInMemoryChecklistStore(): ChecklistStorePort {
  const kept = new Map<string, ChecklistAnswerMap>();
  return {
    load: async (reportKey) => ({ ...(kept.get(reportKey) ?? {}) }),
    save: async (reportKey, answers) => {
      kept.set(reportKey, { ...answers });
    },
  };
}
