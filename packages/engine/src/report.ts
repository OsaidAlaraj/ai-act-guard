// The report (D5): one structure that the screen and the PDF both render, so they cannot differ.
// Pure: the date is given, and every sentence comes from the answers, the rules or the knowledge base.
import { answerEffects, openQuestionLines, openQuestions } from "./effects";
import { unsettledReadings } from "./escalation";
import type { Answers } from "./facts";
import { FULL_FACTS } from "./full/facts";
import type { FullAssessmentResult } from "./full/assessment";
import { evaluateFullRules, type FullObligation, type FullRuleId } from "./full/rules";
import { LEGAL_TEST_STEPS, type LegalTestStep, type StepVerdict } from "./legal-test";
import type { Hint } from "./reading";
import { guidanceForKey, type GuideKey } from "./guidance";
import type { ChecklistAnswer, ChecklistAnswerMap } from "./ports";
import {
  RULE_TEMPLATES,
  TEMPLATES,
  fillTemplate,
  templatesFor,
  type TemplateId,
} from "./templates";
import { tasksFor } from "./tasks";
import {
  ANSWER_MEANING,
  ANSWER_NOTE,
  checklistItems,
  parseChecklistAnswers,
} from "./vendor-checklist";

export { tasksFor };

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
  { id: "guidance", title: "How to do each step" },
  { id: "templates", title: "Templates" },
  { id: "checklist", title: "Vendor checklist" },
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
      /** The guide that explains how to do this step (a next step carries one). */
      readonly guideKey?: GuideKey;
    }
  /** Text the reader copies and sends. */
  | { readonly type: "copy"; readonly text: string }
  /** How to do one next step (T-053): fixed text from the knowledge base, never from a model. */
  | {
      readonly type: "guide";
      readonly key: GuideKey;
      readonly title: string;
      readonly task: string;
      readonly owner: string;
      readonly effort: string;
      /** "Small (indicative estimate)": never hours or money. */
      readonly sizeLabel: string;
      readonly steps: readonly GuideLine[];
      readonly prepare: readonly GuideLine[];
      readonly askVendor: readonly GuideLine[];
      readonly noVendorAsk?: string;
      readonly templates: readonly { readonly id: TemplateId; readonly title: string }[];
    }
  /** A fillable text for a to-do, with the company and tool filled in where known. */
  | {
      readonly type: "template";
      readonly id: TemplateId;
      readonly title: string;
      readonly use: string;
      readonly text: string;
      readonly sources: readonly string[];
    }
  /** Questions to a vendor, which the customer answers Full, Partial or None (their own word). */
  | {
      readonly type: "checklist";
      readonly ruleId: FullRuleId;
      readonly title: string;
      readonly intro: string;
      readonly items: readonly {
        readonly id: string;
        readonly text: string;
        readonly source: string;
        readonly answer?: ChecklistAnswer;
      }[];
    };

/** One line of guidance and the provision id it comes from. */
export interface GuideLine {
  readonly text: string;
  readonly source: string;
}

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
  /** The customer's own checklist answers (item id to answer); anything unknown is dropped. */
  readonly checklist?: ChecklistAnswerMap;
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

/** The reason an open rule carries when nothing more specific than "answer more" can be said. */
const PLAIN_OPEN = "We can’t tell yet: we need to know more about this tool.";

const EFFECTS_MEANING =
  "Under each answer, the count is the number of rules whose verdict would change (including to “Can’t tell yet”) if only that answer were different and every other answer stayed the same. “I don’t know” is not counted as a different choice. An answer with 0 can still change a date, a fine or a reason.";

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

/** Every word a block shows, as one string: for checks that read the whole report. */
export function blockText(block: Block): string {
  switch (block.type) {
    case "text":
    case "copy":
      return block.text;
    case "item":
      return [block.heading, ...block.lines].join(" ");
    case "guide":
      return [
        block.title,
        block.task,
        block.owner,
        block.sizeLabel,
        ...[...block.steps, ...block.prepare, ...block.askVendor].map((l) => l.text),
        block.noVendorAsk ?? "",
        ...block.templates.map((t) => t.title),
      ].join(" ");
    case "template":
      return `${block.title} ${block.use} ${block.text}`;
    case "checklist":
      return [block.title, block.intro, ...block.items.map((i) => i.text)].join(" ");
  }
}

/** The guide for one next step: steps, what to prepare, vendor asks, size and the templates it offers. */
export function guideBlock(
  key: GuideKey,
  role: FullAssessmentResult["role"],
  task: string,
  title: string,
): Extract<Block, { type: "guide" }> {
  const g = guidanceForKey(key, role);
  const ids = key in RULE_TEMPLATES ? templatesFor(key as FullRuleId, role) : [];
  const lines = (list: readonly (readonly [string, string])[]): GuideLine[] =>
    list.map(([text, source]) => ({ text, source }));
  return {
    type: "guide",
    key,
    title,
    task,
    owner: g.owner,
    effort: g.effort,
    sizeLabel: g.sizeLabel,
    steps: lines(g.steps),
    prepare: lines(g.prepare),
    askVendor: lines(g.askVendor),
    ...(g.noVendorAsk ? { noVendorAsk: g.noVendorAsk } : {}),
    templates: ids.map((id) => ({ id, title: TEMPLATES[id].title })),
  };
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
  const effects = answerEffects(answers);
  const affects = (factId: string) => {
    const n = effects.get(factId)!.length;
    return `Changes the verdict of ${n} ${n === 1 ? "rule" : "rules"}.`;
  };
  const groups = openQuestions(answers);
  const asked = new Set(groups.map((g) => g.factId));
  // Open rules the groups do not explain: one with its own reason, or with no question to answer.
  const explained = new Set(groups.flatMap((g) => [...g.settles, ...g.alsoNeeded]));
  const loose = open.filter((o) => o.reason !== PLAIN_OPEN || !explained.has(o.ruleId));
  // Art26 applies or is still open: only then is there a deployer of a high-risk tool to speak of.
  const art26 = all.some((o) => o.ruleId === "Art26" && o.verdict !== "does-not-apply");
  const dated = duties
    .filter((o) => o.appliesFrom)
    .sort((a, b) => a.appliesFrom!.localeCompare(b.appliesFrom!));

  // The to-dos, in the order the next steps list them, each with the guide that explains it.
  const todo: { key: GuideKey; task: string; title: string; ruleId?: FullRuleId }[] = [
    ...(deferred.length
      ? [
          {
            key: "lawyer-2027" as const,
            task: "Ask a lawyer whether the 2027 rule covers you",
            title: "Whether the 2027 rule covers you",
          },
        ]
      : []),
    ...[...duties]
      // Banned practices first, then by the date each duty applies from.
      .sort(
        (a, b) =>
          Number(b.step === "prohibited") - Number(a.step === "prohibited") ||
          (a.appliesFrom ?? "").localeCompare(b.appliesFrom ?? ""),
      )
      .map((o) => ({
        key: o.ruleId,
        ruleId: o.ruleId,
        task: tasksFor(o.ruleId, role)[1],
        title: ruleTitle(o.ruleId),
      })),
  ];
  const dutyOf = (ruleId: FullRuleId) => all.find((o) => o.ruleId === ruleId);
  // A banned practice that applies or is open comes first, before any notice or procedure.
  const bannedOpen = all.some((o) => o.step === "prohibited" && o.verdict !== "does-not-apply");
  const lead: Block[] = bannedOpen
    ? [
        text(
          "Do not use this tool until a lawyer has checked it. A notice or a procedure does not lift a prohibition.",
        ),
      ]
    : result.review.level === "lawyer"
      ? [text("Have a lawyer check this report before you act on anything below.")]
      : [];
  const templateIds = [
    ...new Set(
      todo.flatMap((t) => {
        return t.ruleId ? templatesFor(t.ruleId, role) : [];
      }),
    ),
  ];
  const customer = parseChecklistAnswers(input.checklist);
  const listed = all.filter(
    (o) =>
      checklistItems(o.ruleId).length > 0 &&
      // The engine's own signal that there is a vendor to ask, or a duty of yours that rests on one.
      (o.vendorQuestion || (role === "deployer" && o.verdict === "applies")),
  );
  const CHECKLIST_INTRO: Record<StepVerdict, string> = {
    "does-not-apply":
      "This duty sits with the provider or another party in the supply chain, such as an importer, not with you as a deployer. Ask so you know what your vendor can show you. Your answers do not change any verdict.",
    applies: "This duty is yours. These questions cover what you need from your vendor.",
    "cannot-tell":
      "We can’t tell yet whether this duty reaches you. These are the questions to put to your vendor if it does.",
  };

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
        `${ruleTitle(o.ruleId)}${o.variant?.includes("date-open") ? " (a lawyer has to confirm this date; read literally it is 2 August 2026)" : ""}${o.appliesFrom! <= date ? " — already applies" : ""}`,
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
      ...groups.map((g) =>
        item(g.question, [
          answers[g.factId] === "unknown" ? "You answered “I don’t know”." : "Not answered.",
          ...openQuestionLines(g, ruleTitle),
        ]),
      ),
      ...loose.map((o) => item(ruleTitle(o.ruleId), [o.reason])),
      ...Object.entries(answers)
        .filter(([id, value]) => value === "unknown" && !asked.has(id))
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
      ...todo.map((t, i) => {
        if (t.key === "lawyer-2027") {
          return {
            ...item(`${i + 1}. ${t.task}`, [
              "Who: Management and a lawyer",
              "By when: now",
              "Rough effort: days",
              `If it does, these duties follow: ${deferred.map((o) => ruleTitle(o.ruleId)).join("; ")}`,
            ]),
            guideKey: t.key,
          };
        }
        const o = dutyOf(t.ruleId!)!;
        const [who, , effort] = tasksFor(o.ruleId, role);
        return {
          ...item(`${i + 1}. ${t.task}`, [
            `Who: ${who}`,
            `By when: ${o.appliesFrom ? when(o.appliesFrom, date) : "as soon as you can"}`,
            `Rough effort: ${effort}`,
            `Because of: ${ruleTitle(o.ruleId)}`,
          ]),
          guideKey: t.key,
        };
      }),
    ],
    guidance: todo.length
      ? [...lead, ...todo.map((t) => guideBlock(t.key, role, t.task, t.title))]
      : [],
    templates: templateIds.length
      ? [
          ...lead,
          text(
            "Each template is a draft to copy and fill in. Filling one in does not show that a duty is met.",
          ),
          ...templateIds.map((id): Block => ({
            type: "template",
            id,
            title: TEMPLATES[id].title,
            use: TEMPLATES[id].use,
            text: fillTemplate(id, { company: input.company, tool: input.tool }),
            sources: TEMPLATES[id].provisionIds,
          })),
        ]
      : [],
    checklist: listed.length
      ? [
          ...lead,
          text(
            `Answer each question with what you have seen: Full (${ANSWER_MEANING.full}), Partial (${ANSWER_MEANING.partial}) or None (${ANSWER_MEANING.none}). ${ANSWER_NOTE}`,
          ),
          ...listed.map((o): Block => ({
            type: "checklist",
            ruleId: o.ruleId,
            title: ruleTitle(o.ruleId),
            intro: CHECKLIST_INTRO[o.verdict],
            items: checklistItems(o.ruleId).map((it) => ({
              ...it,
              ...(customer[it.id] ? { answer: customer[it.id] } : {}),
            })),
          })),
        ]
      : [],
    vendor: questions.length
      ? [
          {
            type: "copy",
            text: `Hello,\n\nWe use your tool${input.tool ? ` (${input.tool})` : ""} and are checking our duties under the EU AI Act. Could you answer:\n\n${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}\n\nThank you,\n${input.company}`,
          },
        ]
      : [],
    reasoning: [
      text(EFFECTS_MEANING),
      ...LEGAL_TEST_STEPS.map((step) => {
        const found = all.filter((o) => o.step === step);
        const facts = result.memo.facts.filter((f) => f.step === step);
        return item(STEP_TITLE[step], [
          ...facts.flatMap((f) => [`Your answer: ${f.question} ${f.answer}`, affects(f.factId)]),
          ...found
            .filter((o) => o.verdict !== "does-not-apply")
            .map((o) => `${ruleTitle(o.ruleId)}: ${VERDICT[o.verdict]}`),
          found.length && found.every((o) => o.verdict === "does-not-apply")
            ? "Nothing at this step applies on your answers."
            : "",
        ]);
      }),
    ],
    smallprint: [
      text("AI-generated indicative assessment, not legal advice."),
      item(
        "Laws that apply alongside the AI Act",
        [
          "Data protection: the AI Act does not change the GDPR or the rules on privacy and confidential communications. An impact assessment under the GDPR can be cross-referred to in the fundamental rights assessment (Article 2(7) and Article 27(4)).",
          "Product safety and consumer protection rules stay as they are (Article 2(9)).",
          "National or collective rules can be more favourable to workers who face AI at work (Article 2(11)).",
          art26
            ? "If your tool is high-risk and you are its deployer, then once Article 26 applies to you, you must use the information the provider gives under Article 13 for any data protection impact assessment you have to carry out under Article 35 of the GDPR or, where it applies instead, Article 27 of Directive (EU) 2016/680 (Article 26(9))."
            : "",
          "How these fit your case is not decided here: a lawyer has to check it.",
        ],
        ["AIA-Art2", "AIA-Art27", ...(art26 ? ["AIA-Art26"] : [])],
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
