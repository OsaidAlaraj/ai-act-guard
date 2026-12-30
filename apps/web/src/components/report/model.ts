// What the report screen shows, worked out from the engine's output. Pure: no React, no fetch.
import {
  LEGAL_CONTENT_VERSION,
  evaluateFullRules,
  findBannedWording,
  type Answers,
  type Block,
  type ChecklistAnswerMap,
  type FullAssessmentResult,
  type FullObligation,
  type FullRuleId,
  type Hint,
  type StepVerdict,
} from "@aag/engine";
import { factById, provision } from "../../lib/flow";
import { reportSections } from "../../lib/report-input";
import { sourceLabel } from "../../lib/source-label";
import type { Flow } from "../../lib/flow";
import { sentences } from "../../lib/shared";
import { VERDICT_ORDER } from "../keel/verdict";
import { LANES, type Lane } from "./lanes";

/** The rules that are counted: whether the Act covers the tool at all is said in a sentence. */
export const countedRules = (result: Pick<FullAssessmentResult, "obligations">): FullObligation[] =>
  result.obligations.filter((o) => o.ruleId !== "2-scope");

/** Whether the Act covers the tool at all, said under the headline. */
export const SCOPE_WORDS: Record<StepVerdict, string> = {
  applies: "The AI Act covers this tool.",
  "does-not-apply": "On your answers, the AI Act does not cover this tool.",
  "cannot-tell": "We can’t tell yet whether the AI Act covers this tool.",
};

/** "3 of 42 rules apply to Support Assistant." Both numbers are counts of the engine's rules. */
export function headline(rules: readonly FullObligation[], tool: string): string {
  const applies = rules.filter((o) => o.verdict === "applies").length;
  // "0 apply" reads as good news; while rules are still open it is not news at all.
  if (applies === 0 && rules.some((o) => o.verdict === "cannot-tell")) {
    return `We can’t tell yet which rules apply to ${tool}.`;
  }
  return `${applies} of ${rules.length} rules apply to ${tool}.`;
}

/** The rules in the order the list shows them: what applies, what is open, what does not. */
export function sortRules(rules: readonly FullObligation[]): FullObligation[] {
  return VERDICT_ORDER.flatMap((v) => rules.filter((o) => o.verdict === v));
}

/** The rule the screen opens on: the first that applies, else the first still open, else the first. */
export function firstSelected(rules: readonly FullObligation[]): FullRuleId | undefined {
  return sortRules(rules)[0]?.ruleId;
}

/**
 * The finding whose evidence is shown first. For a tool the Act does not cover, that is the reason
 * it does not, not whichever rule happens to head the list.
 */
export function openingRule(
  result: Pick<FullAssessmentResult, "obligations">,
): FullRuleId | undefined {
  const scope = result.obligations.find((o) => o.ruleId === "2-scope");
  return scope?.verdict === "does-not-apply" ? scope.ruleId : firstSelected(countedRules(result));
}

/** The opening sentence at least three of these rules share, so it can be said once. */
export function sharedOpening(rules: readonly Pick<FullObligation, "reason">[]) {
  const counts = new Map<string, number>();
  for (const { reason } of rules) {
    const first = oneLine(reason);
    counts.set(first, (counts.get(first) ?? 0) + 1);
  }
  const [sentence, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return count >= 3 ? { sentence, count } : undefined;
}

/** The first sentence of a reason: the one line shown under a selected rule. */
export const oneLine = (reason: string): string => sentences(reason)[0] ?? reason;

/** One thing the person told us, or their page said, that the rule's verdict rests on. */
export interface Basis {
  readonly factId: string;
  readonly question: string;
  readonly answer: string;
  /** The words on the page, when the answer was suggested by the page and kept. */
  readonly quote?: string;
}

/** Questions every rule waits on first; they are the page-wide gate, not what this rule rests on. */
const GATES = ["usesAi", "euLink", "scopeExclusion"];

const without = (answers: Answers, id: string): Answers =>
  Object.fromEntries(Object.entries(answers).filter(([key]) => key !== id));

/**
 * The answers this rule's verdict rests on, found by asking the engine: take one answer away
 * and see whether the rule's verdict or reason changes. Nothing is guessed from the wording.
 */
export function basisFor(
  flow: Pick<Flow, "answers" | "hints">,
  ruleId: FullRuleId,
  evaluate: (answers: Answers) => readonly FullObligation[] = evaluateFullRules,
): Basis[] {
  const now = evaluate(flow.answers).find((o) => o.ruleId === ruleId);
  if (!now) return [];
  const out: Basis[] = [];
  for (const [factId, value] of Object.entries(flow.answers)) {
    const fact = factById(factId);
    if (!fact) continue;
    const before = evaluate(without(flow.answers, factId)).find((o) => o.ruleId === ruleId);
    if (before && before.verdict === now.verdict && before.reason === now.reason) continue;
    const hint: Hint | undefined = flow.hints.find((h) => h.factId === factId && h.value === value);
    out.push({
      factId,
      question: fact.question,
      answer: fact.options.find((o) => o.value === value)?.label ?? value,
      ...(hint ? { quote: hint.quote } : {}),
    });
  }
  // A gate changes every rule; it is named only when nothing more specific decides this one.
  const specific = out.filter((b) => !GATES.includes(b.factId));
  return specific.length > 0 ? specific : out;
}

export interface RuleSource {
  readonly id: string;
  readonly label: string;
  readonly binding: boolean;
  readonly url: string;
  /** Wording from the knowledge base, cut at a sentence. Absent when it would print banned wording. */
  readonly excerpt?: string;
  readonly version: string;
}

const EXCERPT_MAX = 300;

/** The opening of a provision's text, cut at a sentence end or a word. */
export function cut(text: string, max = EXCERPT_MAX): string {
  const first = text.split("\n")[0]!.trim();
  if (first.length <= max) return first;
  const head = first.slice(0, max);
  const stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("; "));
  if (stop > max / 2) return head.slice(0, stop + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

/** The provision the rule's verdict cites first, with its own words from the knowledge base. */
export function sourceOf(o: Pick<FullObligation, "citations">): RuleSource | undefined {
  const p = o.citations.map(provision).find((x) => x !== undefined);
  if (!p) return undefined;
  const excerpt = cut(p.text);
  return {
    id: p.id,
    label: sourceLabel(p.title),
    binding: p.binding,
    url: p.sourceUrl,
    ...(findBannedWording(excerpt).length === 0 ? { excerpt } : {}),
    version: LEGAL_CONTENT_VERSION,
  };
}

/** Legal terms that get a gloss: each is defined by an Article 3 provision in the knowledge base. */
export const GLOSS_TERMS: readonly { readonly term: string; readonly provisionId: string }[] = [
  { term: "general-purpose AI model", provisionId: "AIA-Art3-63" },
  { term: "biometric categorisation system", provisionId: "AIA-Art3-40" },
  { term: "emotion recognition system", provisionId: "AIA-Art3-39" },
  { term: "intended purpose", provisionId: "AIA-Art3-12" },
  { term: "systemic risk", provisionId: "AIA-Art3-65" },
  { term: "AI system", provisionId: "AIA-Art3-1" },
  { term: "deep fake", provisionId: "AIA-Art3-60" },
  { term: "profiling", provisionId: "AIA-Art3-52" },
  { term: "deployer", provisionId: "AIA-Art3-4" },
  { term: "provider", provisionId: "AIA-Art3-3" },
];

export interface Gloss {
  readonly term: string;
  readonly label: string;
  readonly binding: boolean;
  readonly text: string;
}

/** The gloss for a term, from the knowledge base; undefined when it is not there or not printable. */
export function glossFor(term: string): Gloss | undefined {
  const entry = GLOSS_TERMS.find((t) => t.term.toLowerCase() === term.toLowerCase());
  const p = entry && provision(entry.provisionId);
  if (!p) return undefined;
  const text = cut(p.text, 260);
  if (findBannedWording(text).length > 0) return undefined;
  return { term: entry.term, label: sourceLabel(p.title), binding: p.binding, text };
}

const TERM_PATTERN = new RegExp(
  `\\b(${GLOSS_TERMS.map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`,
  "gi",
);

/** `text` as plain pieces and glossed terms; each term is glossed once, where it first appears. */
export function splitGlossed(text: string): readonly (string | Gloss)[] {
  const seen = new Set<string>();
  const out: (string | Gloss)[] = [];
  let at = 0;
  for (const match of text.matchAll(TERM_PATTERN)) {
    const key = match[0].toLowerCase();
    const gloss = seen.has(key) ? undefined : glossFor(match[0]);
    if (!gloss) continue;
    seen.add(key);
    if (match.index > at) out.push(text.slice(at, match.index));
    out.push({ ...gloss, term: match[0] });
    at = match.index + match[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export { LANES, type Lane };

export interface Task {
  readonly title: string;
  readonly lane: Lane;
  /** "By 2 August 2026" for a dated step; empty for "Now". */
  readonly due: string;
  readonly who: string;
  readonly effort: string;
  /** The rule line the step comes from. */
  readonly because: string;
  /** How to do the step, from fixed text in the engine; every step has one. */
  readonly guide?: GuideBlock;
  /** The templates the guide offers, filled with the company and tool. */
  readonly templates: readonly TemplateBlock[];
}

export type GuideBlock = Extract<Block, { type: "guide" }>;
export type TemplateBlock = Extract<Block, { type: "template" }>;
export type ChecklistBlock = Extract<Block, { type: "checklist" }>;

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

/** Which lane a step falls in, from its "By when" line: now, within a year, or later. */
export function laneOf(when: string, today: Date): { lane: Lane; due: string } {
  const date = when.match(/\d{4}-\d{2}-\d{2}/)?.[0];
  if (!date || /^(now|as soon)/i.test(when)) return { lane: "Now", due: "" };
  const from = new Date(`${date}T00:00:00Z`);
  const year = new Date(today);
  year.setUTCFullYear(year.getUTCFullYear() + 1);
  return { lane: from <= year ? "Next 12 months" : "Later", due: `By ${day.format(from)}` };
}

type Entry = Extract<Block, { type: "item" }>;

/** The report's own next steps, read from the same section the PDF prints. */
export function tasksOf(flow: Flow, result: FullAssessmentResult, today = new Date()): Task[] {
  const sections = reportSections(flow, result, today.toISOString().slice(0, 10));
  const next = sections.find((s) => s.id === "next");
  if (!next) return [];
  const guides = new Map(
    (sections.find((s) => s.id === "guidance")?.blocks ?? [])
      .filter((b): b is GuideBlock => b.type === "guide")
      .map((g) => [g.key, g] as const),
  );
  const templates = (sections.find((s) => s.id === "templates")?.blocks ?? []).filter(
    (b): b is TemplateBlock => b.type === "template",
  );
  // "First: have a lawyer check" is said in its own card, not as a step.
  return next.blocks
    .filter((b): b is Entry => b.type === "item" && /^\d+\./.test(b.heading))
    .map((step) => {
      const line = (prefix: string) =>
        step.lines
          .find((l) => l.startsWith(prefix))
          ?.slice(prefix.length)
          .trim() ?? "";
      const { lane, due } = laneOf(line("By when:"), today);
      return {
        title: step.heading.replace(/^\d+\.\s*/, ""),
        lane,
        due,
        who: line("Who:"),
        effort: line("Rough effort:"),
        because: line("Because of:"),
        ...(step.guideKey && guides.has(step.guideKey)
          ? { guide: guides.get(step.guideKey)! }
          : {}),
        templates: (step.guideKey ? (guides.get(step.guideKey)?.templates ?? []) : []).flatMap(
          (t) => templates.filter((x) => x.id === t.id),
        ),
      };
    });
}

/** The vendor checklist as the screen shows it: a few lines of words, then one list per rule. */
export function checklistOf(
  flow: Flow,
  result: FullAssessmentResult,
  answers: ChecklistAnswerMap = {},
  today = new Date(),
): { readonly notes: readonly string[]; readonly lists: readonly ChecklistBlock[] } {
  const section = reportSections(flow, result, today.toISOString().slice(0, 10), answers).find(
    (s) => s.id === "checklist",
  );
  const blocks = section?.blocks ?? [];
  return {
    notes: blocks.flatMap((b) => (b.type === "text" ? [b.text] : [])),
    lists: blocks.filter((b): b is ChecklistBlock => b.type === "checklist"),
  };
}
