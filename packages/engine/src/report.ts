// The report (D5): one structure that the screen and the PDF both render, so they cannot differ.
// Pure: the date is given, and every sentence comes from the answers, the rules or the knowledge base.
import type { Answers } from "./facts";
import { FULL_FACTS } from "./full/facts";
import type { FullAssessmentResult } from "./full/assessment";
import { evaluateFullRules, type FullObligation, type FullRuleId } from "./full/rules";
import { LEGAL_TEST_STEPS, type LegalTestStep, type StepVerdict } from "./legal-test";
import type { Hint } from "./reading";

export const REPORT_SECTIONS = [
  { id: "persona", title: "The company and the tool" },
  { id: "role", title: "Your role" },
  { id: "verdicts", title: "Verdicts" },
  { id: "changes", title: "What would change this" },
  { id: "rules", title: "Rules that apply" },
  { id: "timeline", title: "Your deadlines" },
  { id: "missing", title: "What is missing" },
  { id: "next", title: "Next steps" },
  { id: "vendor", title: "Questions for your vendor" },
  { id: "reasoning", title: "How we reached this" },
  { id: "smallprint", title: "Small print" },
] as const;

export type SectionId = (typeof REPORT_SECTIONS)[number]["id"];

export type Block =
  | { readonly type: "text"; readonly text: string }
  | {
      readonly type: "item";
      readonly heading: string;
      readonly lines: readonly string[];
      readonly sources?: readonly string[];
    }
  /** Text the reader copies and sends. */
  | { readonly type: "copy"; readonly text: string };

export interface ReportSection {
  readonly id: SectionId;
  readonly title: string;
  readonly blocks: readonly Block[];
}

export interface ReportInput {
  readonly company: string;
  readonly tool: string;
  readonly link: string;
  readonly answers: Answers;
  readonly hints: readonly Hint[];
  readonly disagreed: readonly string[];
  readonly result: FullAssessmentResult;
  /** The day the report is made, as YYYY-MM-DD. */
  readonly date: string;
  readonly ruleTitle: (ruleId: FullRuleId) => string;
}

const VERDICT: Record<StepVerdict, string> = {
  applies: "Applies",
  "does-not-apply": "Does not apply",
  "cannot-tell": "Can’t tell yet",
};

const STEP_TITLE: Record<LegalTestStep, string> = {
  start: "Start: is it an AI system the law reaches?",
  prohibited: "Is it a banned practice?",
  role: "Your role",
  "high-risk": "Is it high-risk?",
  exemption: "Does an exception apply?",
  transparency: "Transparency duties",
  literacy: "AI literacy",
  verdict: "Duties that follow",
};

/** Who does what, as a concrete task. Typed by rule id, so no rule ships without one. */
const TASKS: Readonly<Record<FullRuleId, readonly [who: string, task: string, effort: string]>> = {
  "2-scope": [
    "Management",
    "Write down that the AI Act reaches this tool, and keep this report with it.",
    "under an hour",
  ],
  "5-1-a": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-b": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-ba": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-bb": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-c": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-d": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-e": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-f": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-g": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "5-1-h": [
    "Management and a lawyer",
    "Stop the planned use and get a written legal view.",
    "days",
  ],
  "25-1": [
    "Management and a lawyer",
    "Decide whether you keep the change that makes you the provider, and record the decision.",
    "days",
  ],
  "6-2": [
    "Product owner",
    "Record the tool as high-risk in your list of AI tools, with the intended purpose.",
    "a day",
  ],
  "6-3": [
    "Product owner and a lawyer",
    "Write down which limited task the tool does and why it does not sway decisions.",
    "days",
  ],
  "6-4": ["Product owner", "Write the exception assessment and register the tool.", "days"],
  "50-1": [
    "Product and design",
    "Add a clear “you are talking to AI” notice at first contact.",
    "a few days",
  ],
  "50-2": ["Engineering", "Add machine-readable marking to generated content.", "weeks"],
  "50-3": [
    "Operations",
    "Add a notice telling people the tool is reading emotions or sorting them.",
    "a few days",
  ],
  "50-4a": ["Communications", "Label deep fake content where people see it.", "a few days"],
  "50-4b": [
    "Communications",
    "Label AI-written public-interest text, or add real editorial review.",
    "a few days",
  ],
  Art4: [
    "HR or team leads",
    "Plan AI literacy for the staff who use the tool and keep a record of it.",
    "a few days",
  ],
  Art9: [
    "Engineering and quality",
    "Set up a risk management file and review it on a schedule.",
    "weeks",
  ],
  Art10: ["Data team", "Document the data sets, their origin and the bias checks.", "weeks"],
  Art11: ["Engineering", "Write the technical documentation.", "weeks"],
  Art12: ["Engineering", "Build automatic event logging into the tool.", "weeks"],
  Art13: ["Product", "Write instructions for use for the businesses that run the tool.", "days"],
  Art14: [
    "Product and design",
    "Design the controls a person uses to watch, override and stop the tool.",
    "weeks",
  ],
  Art15: [
    "Engineering",
    "Test accuracy, robustness and security, and state the accuracy figures.",
    "weeks",
  ],
  Art16: [
    "Management and quality",
    "Plan the quality system and the other provider duties in Article 16.",
    "months",
  ],
  Art26: [
    "Operations and HR",
    "Name who oversees the tool, keep its logs and inform workers before use.",
    "weeks",
  ],
  Art27: [
    "Management and data protection",
    "Assess the impact on fundamental rights before first use.",
    "weeks",
  ],
  Art86: [
    "HR",
    "Prepare a plain explanation of the tool’s role in each decision, ready on request.",
    "days",
  ],
  "49-1": ["Product owner", "Register yourself and the tool in the EU database.", "a day"],
  "49-3": ["Operations", "Register your use of the tool in the EU database.", "a day"],
};

const factOf = (id: string) => FULL_FACTS.find((f) => f.id === id);
const questionOf = (id: string) => factOf(id)?.question ?? id;
const labelOf = (id: string, value: string | undefined) =>
  factOf(id)?.options.find((o) => o.value === value)?.label ?? "not answered";

/** For each rule, one answer that would give a different verdict. */
function flips(answers: Answers, obligations: readonly FullObligation[]) {
  const found = new Map<FullRuleId, { factId: string; value: string; verdict: StepVerdict }>();
  for (const fact of FULL_FACTS) {
    if (answers[fact.id] === undefined) continue;
    for (const { value } of fact.options) {
      if (value === "unknown" || value === answers[fact.id]) continue;
      for (const other of evaluateFullRules({ ...answers, [fact.id]: value })) {
        const now = obligations.find((o) => o.ruleId === other.ruleId)!;
        if (other.verdict === now.verdict) continue;
        const held = found.get(other.ruleId);
        // A settled verdict says more than "we would not know".
        if (!held || (held.verdict === "cannot-tell" && other.verdict !== "cannot-tell")) {
          found.set(other.ruleId, { factId: fact.id, value, verdict: other.verdict });
        }
      }
    }
  }
  return found;
}

/** Rules grouped by the answer that would move them and what they would then read. */
function groupBy(all: readonly FullObligation[], changed: ReturnType<typeof flips>) {
  const groups = new Map<string, FullRuleId[]>();
  for (const { ruleId } of all) {
    const flip = changed.get(ruleId);
    if (!flip) continue;
    const key = `${flip.factId}|${flip.value}|${VERDICT[flip.verdict]}`;
    groups.set(key, [...(groups.get(key) ?? []), ruleId]);
  }
  return groups;
}

const when = (date: string, today: string) =>
  date <= today ? `now (applies since ${date})` : `before ${date}`;

export function buildReport(input: ReportInput): readonly ReportSection[] {
  const { answers, result, ruleTitle, hints, date } = input;
  const all = result.obligations;
  const yes = all.filter((o) => o.verdict === "applies");
  const open = all.filter((o) => o.verdict === "cannot-tell");
  const text = (value: string): Block => ({ type: "text", text: value });
  const item = (heading: string, lines: readonly string[], ids?: readonly string[]): Block => ({
    type: "item",
    heading,
    lines: lines.filter(Boolean),
    ...(ids ? { sources: ids } : {}),
  });
  const contradictions = hints.filter((h) => answers[h.factId] && answers[h.factId] !== h.value);
  const unconfirmed = hints.filter((h) => answers[h.factId] === undefined);
  const questions = all.flatMap((o) => (o.vendorQuestion ? [o.vendorQuestion] : []));
  const changed = flips(answers, all);
  const role = result.role;
  const dated = yes
    .filter((o) => o.appliesFrom)
    .sort((a, b) => a.appliesFrom!.localeCompare(b.appliesFrom!));

  const blocks: Record<SectionId, readonly Block[]> = {
    persona: [
      item(input.company, [`Tool: ${input.tool}`, input.link && `Page given: ${input.link}`]),
      ...unconfirmed.map((h) =>
        item("Unconfirmed, suggested from your text", [
          `${questionOf(h.factId)} ${labelOf(h.factId, h.value)}`,
          `“${h.quote}”`,
        ]),
      ),
    ],
    role: [
      text(
        {
          provider: "Provider: you develop the tool and offer it.",
          deployer: "Deployer: you use a tool someone else developed.",
          both: "Provider and deployer: you developed the tool and also run it.",
          unknown: "Not known yet. Duties that depend on it are marked “Can’t tell yet”.",
        }[role],
      ),
    ],
    // What needs attention in full; a rule that does not apply gets its reason and main source.
    verdicts: all.map((o) =>
      o.verdict === "does-not-apply"
        ? item(
            `${VERDICT[o.verdict]}: ${ruleTitle(o.ruleId)}`,
            [`${o.reason} (Confidence: ${o.confidence.level}.)`],
            o.citations.slice(0, 1),
          )
        : item(
            `${VERDICT[o.verdict]}: ${ruleTitle(o.ruleId)}`,
            [
              o.reason,
              o.appliesTo ? `Role: ${o.appliesTo}` : "",
              `Confidence: ${o.confidence.level}. ${o.confidence.reason}`,
              ...o.missingFacts.map((id) => `Missing: ${questionOf(id)}`),
            ],
            o.citations,
          ),
    ),
    // One entry per answer that would matter, naming every verdict it would move.
    changes: [...groupBy(all, changed)].map(([key, rules]) => {
      const { factId, value } = changed.get(rules[0]!)!;
      return item(`If “${questionOf(factId)}” were “${labelOf(factId, value)}”`, [
        `${key.split("|")[2]}: ${rules.map(ruleTitle).join("; ")}.`,
      ]);
    }),
    rules: yes.map((o) =>
      item(
        ruleTitle(o.ruleId),
        [o.reason, o.appliesFrom ? `Applies from ${o.appliesFrom}` : ""],
        o.citations,
      ),
    ),
    timeline: dated.map((o) =>
      item(o.appliesFrom!, [
        `${ruleTitle(o.ruleId)}${o.appliesFrom! <= date ? " — already applies" : ""}`,
      ]),
    ),
    missing: [
      ...open.map((o) =>
        item(ruleTitle(o.ruleId), [o.reason, ...o.missingFacts.map((id) => questionOf(id))]),
      ),
      ...Object.entries(answers)
        .filter(([, value]) => value === "unknown")
        .map(([id]) => item("You answered “I don’t know”", [questionOf(id)])),
      ...contradictions.map((h) =>
        item("Your text and your answer differ", [
          questionOf(h.factId),
          `Your answer: ${labelOf(h.factId, answers[h.factId])}`,
          `Your text says: “${h.quote}”`,
        ]),
      ),
      ...input.disagreed.map((id) =>
        item("Automated readings of your text disagreed", [questionOf(id)]),
      ),
    ],
    next: [...yes]
      // Banned practices first, then by the date each duty applies from.
      .sort(
        (a, b) =>
          Number(b.step === "prohibited") - Number(a.step === "prohibited") ||
          (a.appliesFrom ?? "").localeCompare(b.appliesFrom ?? ""),
      )
      .map((o, i) => {
        const [who, task, effort] = TASKS[o.ruleId];
        return item(`${i + 1}. ${task}`, [
          `Who: ${who}`,
          `By when: ${o.appliesFrom ? when(o.appliesFrom, date) : "as soon as you can"}`,
          `Rough effort: ${effort}`,
          `Because of: ${ruleTitle(o.ruleId)}`,
        ]);
      }),
    vendor: questions.length
      ? [
          {
            type: "copy",
            text: `Hello,\n\nWe use your tool${input.tool ? ` (${input.tool})` : ""} and are checking our duties under the EU AI Act. Could you answer:\n\n${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nThank you,\n${input.company}`,
          },
        ]
      : [],
    reasoning: LEGAL_TEST_STEPS.map((step) => {
      const found = all.filter((o) => o.step === step);
      const asked = result.memo.facts.filter((f) => f.step === step);
      return item(STEP_TITLE[step], [
        ...asked.map((f) => `Your answer: ${f.question} ${f.answer}`),
        ...found
          .filter((o) => o.verdict !== "does-not-apply")
          .map((o) => `${ruleTitle(o.ruleId)}: ${VERDICT[o.verdict]}`),
        found.length && found.every((o) => o.verdict === "does-not-apply")
          ? "Nothing at this step applies on your answers."
          : "",
      ]);
    }),
    smallprint: [
      text("AI-generated indicative assessment, not legal advice."),
      text(`Made on ${date}. Legal content version ${result.legalContentVersion}.`),
      text(
        "The verdicts come from fixed rules, not from an AI model. An AI model is used only to suggest answers from a page or description you add.",
      ),
      text(
        "Data handling: your details are sent to this app’s server only to read the page you add and to make the PDF. Nothing is stored there.",
      ),
      text(
        result.review.level === "automatic"
          ? "Talk to an expert if anything here is unclear to you."
          : `Talk to a ${result.review.level === "lawyer" ? "lawyer" : "compliance expert"}: ${result.review.fired.map((f) => f.reason).join(" ")}`,
      ),
    ],
  };

  return REPORT_SECTIONS.map(({ id, title }) => ({
    id,
    title,
    blocks: blocks[id].length ? blocks[id] : [text("Nothing to list here.")],
  }));
}
