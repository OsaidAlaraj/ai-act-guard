// The report (D5): one structure that the screen and the PDF both render, so they cannot differ.
// Pure: the date is given, and every sentence comes from the answers, the rules or the knowledge base.
import { unsettledReadings } from "./escalation";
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
  { id: "penalties", title: "What a breach could cost" },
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
  /** The model that read a page or description; empty when none did. */
  readonly model: string;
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
    "Do not place it on the market, put it into service or use it. Ask a lawyer whether the prohibition applies.",
    "days",
  ],
  "5-1-b": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-ba": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-bb": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-c": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-d": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-e": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-f": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-g": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-h": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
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
    "Check that the tool meets a listed condition and poses no significant risk of harm, and record why.",
    "days",
  ],
  "6-4": ["Product owner", "Write the exception assessment and register the tool.", "days"],
  "50-1": [
    "Product and design",
    "Add a clear “you are talking to AI” notice at first contact.",
    "a few days",
  ],
  "50-2": [
    "Engineering",
    "Mark generated content so that it is machine-readable and detectable.",
    "weeks",
  ],
  "50-3": [
    "Operations",
    "Add a notice telling people the tool is reading emotions or sorting them.",
    "a few days",
  ],
  "50-4a": ["Communications", "Label deep fake content where people see it.", "a few days"],
  "50-4b": [
    "Communications",
    "Label it, or have it go through human review or editorial control, with a person or organisation holding editorial responsibility.",
    "a few days",
  ],
  Art4: [
    "HR or team leads",
    "Take measures to support the AI literacy of staff and others who operate or use the tool for you.",
    "a few days",
  ],
  Art9: [
    "Engineering and quality",
    "Set up a risk management file and review it on a schedule.",
    "weeks",
  ],
  Art10: [
    "Data team",
    "Govern the data sets so they are relevant and representative, and examine and reduce bias (testing data only, where no model is trained).",
    "weeks",
  ],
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
    "Design, build and test for accuracy, robustness and security, and state the accuracy figures.",
    "weeks",
  ],
  Art16: [
    "Management and quality",
    "Put in place the quality system and the other provider duties in Article 16.",
    "months",
  ],
  Art26: [
    "Operations and HR",
    "Follow the instructions for use; give trained people oversight; check the input data you control; monitor it and report risks and incidents; keep the logs you control for at least six months; if you are the employer, inform workers and their representatives before use at work; if it may present a risk, tell the provider or distributor and the authority and stop using it; tell people who are subject to its decisions.",
    "weeks",
  ],
  Art27: [
    "Management and data protection",
    "Assess the impact on fundamental rights before first use, and notify the authority of the result.",
    "weeks",
  ],
  Art86: [
    "HR",
    "On request, explain the tool’s role and the main elements of a decision with legal or similarly significant effect that the person sees as harming their health, safety or fundamental rights.",
    "days",
  ],
  Art17: [
    "Management and quality",
    "Write down a quality management system: policies and procedures for design, testing, data, risk, monitoring after sale, incident reporting, records and who is accountable.",
    "months",
  ],
  Art18: [
    "Quality and engineering",
    "Keep the technical documentation, quality papers and EU declaration for 10 years, and the logs the tool generates for at least six months.",
    "weeks",
  ],
  Art20: [
    "Quality and management",
    "Set up how you correct, withdraw or recall the tool, tell distributors and deployers, and answer an authority’s requests for documents and logs.",
    "weeks",
  ],
  "25-4": [
    "Product owner and a lawyer",
    "Agree in writing with each supplier of a model, tool, service or component what information, technical access and help you need.",
    "weeks",
  ],
  Art43: [
    "Product owner and a lawyer",
    "Put the tool through the assessment procedure, draw up the EU declaration and apply the marking, before it is placed on the market.",
    "months",
  ],
  Art72: [
    "Engineering and quality",
    "Set up post-market monitoring and write its plan as part of the technical documentation.",
    "weeks",
  ],
  Art73: [
    "Management and quality",
    "Agree who reports a serious incident to the authority, and within what time (15 days; 2 days for a widespread infringement; 10 days if someone died).",
    "days",
  ],
  Art53: [
    "Engineering and a lawyer",
    "Keep the model’s technical documentation, give downstream builders the information they need, set a copyright policy, and publish the training-content summary.",
    "months",
  ],
  Art55: [
    "Engineering, security and a lawyer",
    "Evaluate the model including adversarial testing, assess and reduce systemic risks, report serious incidents to the AI Office, secure the model, and notify the Commission.",
    "months",
  ],
  Art22: [
    "Management and a lawyer",
    "Appoint, by written mandate, an authorised representative in the EU before the tool is made available there.",
    "weeks",
  ],
  Art23: [
    "Product owner and a lawyer",
    "Before placing the tool on the EU market, check the provider’s assessment, documentation, marking, written declaration and authorised representative; put your name and address on it and keep the papers for 10 years.",
    "weeks",
  ],
  Art24: [
    "Operations and a lawyer",
    "Before making the tool available, check its marking, the written declaration and the instructions for use; set up how you pass on risks and withdraw or recall a tool.",
    "weeks",
  ],
  Art54: [
    "Management and a lawyer",
    "Appoint, by written mandate, an authorised representative in the EU before the model is placed on the EU market.",
    "weeks",
  ],
  Art60: [
    "Product owner and a lawyer",
    "Before any real-world test: write the testing plan, get the authority’s agreement, register the test, and collect the informed consent of the people tested.",
    "months",
  ],
  "49-1": ["Product owner", "Register yourself and the tool in the EU database.", "a day"],
  "49-3": ["Operations", "Register your use of the tool in the EU database.", "a day"],
};

/** A deployer does not document the exception; it asks the provider for it (Article 6(4)). */
export function tasksFor(ruleId: FullRuleId, role: FullAssessmentResult["role"]) {
  if (ruleId === "6-3" && role === "deployer") {
    return [
      "Operations",
      "Ask the provider for its documented Article 6(3) assessment.",
      "under an hour",
    ] as const;
  }
  if (ruleId === "6-3" && role !== "provider") {
    return [
      "Product owner",
      "Find out who the provider is and get their documented Article 6(3) assessment; if that is you, write it.",
      "under an hour",
    ] as const;
  }
  return TASKS[ruleId];
}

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

/** What the "other" tier names: duties Article 99(3) to (5) does not list, so Article 99(1) governs. */
const OTHER_LABEL: Readonly<Partial<Record<FullRuleId, string>>> = {
  Art27: "27",
  Art60: "60",
  Art72: "72",
  Art73: "73",
  Art86: "86",
  "49-3": "49(3)",
};

/** Which fine ceiling in Art. 99 (or Art. 101) a rule falls under. Typed by rule id, so none is forgotten. */
const FINE_TIER: Readonly<Record<FullRuleId, "none" | "ban" | "duty" | "gpai" | "other">> = {
  "2-scope": "none",
  "5-1-a": "ban",
  "5-1-b": "ban",
  "5-1-ba": "ban",
  "5-1-bb": "ban",
  "5-1-c": "ban",
  "5-1-d": "ban",
  "5-1-e": "ban",
  "5-1-f": "ban",
  "5-1-g": "ban",
  "5-1-h": "ban",
  "25-1": "duty",
  "6-2": "none",
  "6-3": "none",
  "6-4": "none",
  "50-1": "duty",
  "50-2": "duty",
  "50-3": "duty",
  "50-4a": "duty",
  "50-4b": "duty",
  Art4: "none",
  Art9: "duty",
  Art10: "duty",
  Art11: "duty",
  Art12: "duty",
  Art13: "duty",
  Art14: "duty",
  Art15: "duty",
  Art16: "duty",
  "25-4": "duty",
  Art17: "duty",
  Art18: "duty",
  Art20: "duty",
  Art22: "duty",
  Art23: "duty",
  Art24: "duty",
  Art26: "duty",
  Art27: "other",
  Art43: "duty",
  Art53: "gpai",
  Art54: "gpai",
  Art55: "gpai",
  Art60: "other",
  Art72: "other",
  Art73: "other",
  Art86: "other",
  "49-1": "duty",
  "49-3": "other",
};

function articleList(ids: readonly FullRuleId[]): string {
  const names = [...new Set(ids.map((id) => OTHER_LABEL[id]).filter(Boolean))] as string[];
  const last = names.pop();
  return `Article${names.length ? "s" : ""} ${names.length ? `${names.join(", ")} and ${last}` : last}`;
}

function penaltyBlocks(
  ruleIds: readonly FullRuleId[],
  item: (heading: string, lines: readonly string[], ids?: readonly string[]) => Block,
  text: (value: string) => Block,
  size?: string,
): readonly Block[] {
  const tiers = new Set(ruleIds.map((id) => FINE_TIER[id]));
  const intro =
    "These are the ceilings the law sets, not a forecast. Each country’s authority sets the actual fine and must keep it effective, proportionate and dissuasive.";
  const bySize =
    size === "sme"
      ? "As a small or medium-sized business, including a start-up, each fine under Article 99 is capped at the lower of the two amounts (Article 99(6)). Article 101, for model providers, has no such rule."
      : size === "smc"
        ? "As a small mid-cap company, the lower of the two amounts is the cap on the 15 million and 7.5 million ceilings, not for the banned practices (Article 99(6a)). Article 101, for model providers, has no such rule."
        : "Small and medium-sized businesses, including start-ups, are capped at the lower of the two amounts for each fine under Article 99 (Article 99(6)). Small mid-cap companies get the same for the 15 million and 7.5 million ceilings only (Article 99(6a)). Article 101 has no such rule.";
  return [
    text(intro),
    text(bySize),
    ...(tiers.has("ban")
      ? [
          item(
            "Banned practices",
            ["Up to EUR 35 million or 7% of worldwide yearly turnover, whichever is higher."],
            ["AIA-Art99"],
          ),
        ]
      : []),
    ...(tiers.has("duty")
      ? [
          item(
            "Provider, deployer and transparency duties",
            [
              "Up to EUR 15 million or 3% of worldwide yearly turnover, whichever is higher.",
              "This covers the provider duties in Article 16 (a company that becomes the provider under Article 25(1) carries them too), the duties of authorised representatives, importers and distributors in Articles 22 to 24, the deployer duties in Article 26, the transparency duties in Article 50, and the obligations in Article 25(2) and (4) (Article 99(4)).",
            ],
            ["AIA-Art99"],
          ),
        ]
      : []),
    ...(tiers.has("other")
      ? [
          item(
            "Other duties in this report",
            [
              `${articleList(ruleIds.filter((id) => FINE_TIER[id] === "other"))} ${ruleIds.filter((id) => FINE_TIER[id] === "other").length > 1 ? "are" : "is"} not named in the ceilings of Article 99(3) to (5). Each country sets the penalty under Article 99(1); a lawyer has to check what applies to you.`,
            ],
            ["AIA-Art99"],
          ),
        ]
      : []),
    ...(tiers.has("gpai")
      ? [
          item(
            "General-purpose AI model providers",
            [
              "The Commission can fine up to 3% of worldwide yearly turnover or EUR 15 million, whichever is higher. Its powers to fine start on 2 August 2026.",
            ],
            ["AIA-Art101"],
          ),
        ]
      : []),
    item(
      "Wrong or misleading information to an authority",
      ["Up to EUR 7.5 million or 1% of worldwide yearly turnover, whichever is higher."],
      ["AIA-Art99"],
    ),
  ];
}

const when = (date: string, today: string) =>
  date <= today ? `now (applies since ${date})` : `before ${date}`;

export function buildReport(input: ReportInput): readonly ReportSection[] {
  const { answers, result, ruleTitle, hints, date } = input;
  const all = result.obligations;
  const yes = all.filter((o) => o.verdict === "applies");
  // "The Act reaches this tool" is a finding, not something with a task or a deadline.
  const duties = yes.filter((o) => o.ruleId !== "2-scope");
  const open = all.filter((o) => o.verdict === "cannot-tell");
  const text = (value: string): Block => ({ type: "text", text: value });
  const item = (heading: string, lines: readonly string[], ids?: readonly string[]): Block => ({
    type: "item",
    heading,
    lines: lines.filter(Boolean),
    ...(ids ? { sources: ids } : {}),
  });
  const contradictions = hints.filter((h) => answers[h.factId] && answers[h.factId] !== h.value);
  const questions = [...new Set(all.flatMap((o) => (o.vendorQuestion ? [o.vendorQuestion] : [])))];
  const changed = flips(answers, all);
  // Art. 111(2): answered, and still not ours to decide.
  const deferred = open.filter((o) => o.variant?.includes("lawyer-2027"));
  const dateOpen = duties.filter((o) => o.variant?.includes("date-open"));
  const role = result.role;
  const dated = duties
    .filter((o) => o.appliesFrom)
    .sort((a, b) => a.appliesFrom!.localeCompare(b.appliesFrom!));

  const blocks: Record<SectionId, readonly Block[]> = {
    persona: [
      item(input.company, [`Tool: ${input.tool}`, input.link && `Page given: ${input.link}`]),
    ],
    role: [
      text(
        {
          provider: "Provider: you develop the tool and offer it.",
          deployer: "Deployer: you use a tool someone else developed.",
          both: "Provider and deployer: you use the tool, and you also count as its provider (you developed it, or Article 25 applies).",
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
    penalties: penaltyBlocks(
      // Through the product route the duties wait for a lawyer, but the ceilings are the same.
      [...yes, ...open.filter((o) => o.variant?.includes("lawyer-product"))].map((o) => o.ruleId),
      item,
      text,
      answers.companySize,
    ),
    missing: [
      ...(dateOpen.length
        ? [
            item(
              "A lawyer has to confirm these dates",
              [
                `${dateOpen.map((o) => ruleTitle(o.ruleId)).join("; ")}.`,
                "Article 113(c) delays only Chapter III, Sections 1 to 3. These duties sit elsewhere, so read literally they apply from 2 August 2026, although they cover systems classified as high-risk, which for your tool starts later. We show the later date; a lawyer should confirm it.",
              ],
              ["AIA-Art113"],
            ),
          ]
        : []),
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
      ...unsettledReadings(answers, input.disagreed).map((id) =>
        item("Automated readings of your text disagreed", [questionOf(id)]),
      ),
    ],
    next: [
      ...(result.review.level === "automatic"
        ? []
        : [
            item(
              `First: have a ${result.review.level === "lawyer" ? "lawyer" : "compliance expert"} check this before you act`,
              result.review.fired.map((f) => f.reason),
            ),
          ]),
      ...(deferred.length
        ? [
            item("1. Ask a lawyer whether the 2027 rule covers you", [
              "Who: Management and a lawyer",
              "By when: now",
              "Rough effort: days",
              `If it does, these duties follow: ${deferred.map((o) => ruleTitle(o.ruleId)).join("; ")}`,
            ]),
          ]
        : []),
      ...[...duties]
        // Banned practices first, then by the date each duty applies from.
        .sort(
          (a, b) =>
            Number(b.step === "prohibited") - Number(a.step === "prohibited") ||
            (a.appliesFrom ?? "").localeCompare(b.appliesFrom ?? ""),
        )
        .map((o, i) => {
          const [who, task, effort] = tasksFor(o.ruleId, role);
          return item(`${i + (deferred.length ? 2 : 1)}. ${task}`, [
            `Who: ${who}`,
            `By when: ${o.appliesFrom ? when(o.appliesFrom, date) : "as soon as you can"}`,
            `Rough effort: ${effort}`,
            `Because of: ${ruleTitle(o.ruleId)}`,
          ]);
        }),
    ],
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
      item(
        "Laws that apply alongside the AI Act",
        [
          "Data protection: the AI Act does not change the GDPR or the rules on privacy and confidential communications. An impact assessment under the GDPR can be cross-referred to in the fundamental rights assessment (Article 2(7) and Article 27(4)).",
          "Product safety and consumer protection rules stay as they are (Article 2(9)).",
          "National or collective rules can be more favourable to workers who face AI at work (Article 2(11)).",
          "How these fit your case is not decided here: a lawyer has to check it.",
        ],
        ["AIA-Art2", "AIA-Art27"],
      ),
      item(
        "Rights of the people your tool affects, and of your staff",
        [
          "Anyone who has grounds to think the AI Act has been infringed may complain to the market surveillance authority, whatever other remedies they have (Article 85).",
          "People who report infringements of the AI Act are protected under the EU whistleblower directive (Article 87).",
        ],
        ["AIA-Art85", "AIA-Art87"],
      ),
      text(`Legal content version ${result.legalContentVersion}.`),
      text("The next steps are a draft that no lawyer has reviewed."),
      text(
        input.model
          ? `Model used: ${input.model}, to suggest answers from your page or description. The verdicts come from fixed rules, not from a model.`
          : "Model used: none. The verdicts come from fixed rules, not from an AI model.",
      ),
      text(
        "Data handling: a page, file or description you add is sent to this app’s server and read by an AI model, which may be run by another company such as Google. Your answers are sent to the server to make the PDF. Every result shown is recorded, with your answers, company and tool name, page address and any quoted words, in a log our experts can read. If your result needs an expert’s check, it also goes to their queue. An expert may ask an AI model to summarise a stored case.",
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
