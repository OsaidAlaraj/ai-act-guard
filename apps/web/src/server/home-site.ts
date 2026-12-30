// The examples on the front page, worked out by the rules engine from invented answers, so the
// numbers, names and rows on the page can only be what a real report shows.
import { FULL_SCENARIOS, evaluateFullRules, runFull, type StepVerdict } from "@aag/engine";
import {
  basisFor,
  checklistOf,
  countedRules,
  headline,
  sortRules,
  sourceOf,
  tasksOf,
} from "../components/report/model";
import { restore, ruleTitle } from "../lib/flow";
import { sampleFlow } from "../lib/sample-flow";

const MARK = { applies: "a", "cannot-tell": "u", "does-not-apply": "d" } as const satisfies Record<
  StepVerdict,
  string
>;
const QUOTE = "Ranks every applicant from 1 to 100";
const scenario = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!.facts;
const marksOf = (answers: Record<string, string | undefined>) =>
  countedRules({ obligations: evaluateFullRules(answers as never) })
    .map((o) => MARK[o.verdict])
    .join("");

/** A finished check of an invented tool, as the flow holds it. */
const flowOf = (id: string, company: string, tool: string, extra: object = {}) => {
  const facts = scenario(id);
  return {
    started: true,
    confirmed: true,
    company,
    tool,
    link: "",
    answers: facts,
    order: runFull(facts).questionsAsked,
    ...extra,
  };
};
const worked = (raw: object) => {
  const flow = restore(JSON.stringify(raw));
  const { result } = runFull(flow.answers);
  const rules = countedRules(result);
  const count = (v: StepVerdict) => rules.filter((o) => o.verdict === v).length;
  return {
    flow,
    result,
    rules,
    marks: rules.map((o) => MARK[o.verdict]).join(""),
    applies: count("applies"),
    cannotTell: count("cannot-tell"),
    doesNotApply: count("does-not-apply"),
  };
};

export interface HomeSite {
  readonly hero: readonly {
    readonly label: string;
    readonly note: string;
    readonly tool: string;
    readonly marks: string;
    readonly applies: number;
    readonly cannotTell: number;
    readonly doesNotApply: number;
    readonly headline: string;
  }[];
  readonly titles: readonly string[];
  readonly story: {
    readonly stages: readonly string[];
    readonly marks: string;
    readonly applies: number;
    readonly total: number;
    readonly tool: string;
    readonly company: string;
    readonly quote: string;
    readonly basis: { readonly question: string; readonly answer: string };
    readonly source: { readonly label: string; readonly excerpt?: string | undefined };
    readonly title: string;
    readonly from: string;
    readonly tasks: readonly { title: string; due: string; who: string; lane: string }[];
    readonly vendor: readonly string[];
    readonly picks: readonly { title: string; article: string }[];
  };
}

export function homeSite(today = new Date()): HomeSite {
  const screen = flowOf("H1", "Fjord Talent GmbH", "ScreenWise", {
    link: "https://screenwise.example",
    hints: [{ factId: "hiringUse", value: scenario("H1").hiringUse, quote: QUOTE }],
  });
  const orchard = { ...sampleFlow(), tool: "Orchard Reply" };
  const cases: [string, string, object][] = [
    ["CV screener you use", "Ranks applicants for you", screen],
    [
      "CV screener you build",
      "The same tool, sold to others",
      flowOf("H2", "TalentCo", "TalentRank"),
    ],
    ["Support chatbot", "Writes replies to customers", orchard],
    ["Emotion reader", "Watches how staff feel", flowOf("H8", "Harbor Mill Foods", "Mood Watch")],
  ];
  const hero = cases.map(([label, note, raw]) => {
    const w = worked(raw);
    const tool = (raw as { tool: string }).tool;
    return {
      label,
      note,
      tool,
      marks: w.marks,
      applies: w.applies,
      cannotTell: w.cannotTell,
      doesNotApply: w.doesNotApply,
      headline: headline(w.rules, tool),
    };
  });
  const s = worked(screen);
  const open = s.rules.find((o) => o.ruleId === "6-2")!;
  const order = s.flow.order;
  const roleQuestion = order.find((q) => /role/i.test(q))!;
  const after = (upTo: string) => {
    const n = order.indexOf(upTo) + 1;
    return marksOf(Object.fromEntries(order.slice(0, n).map((q) => [q, s.flow.answers[q]])));
  };
  const source = sourceOf(open)!;
  return {
    hero,
    titles: s.rules.map((o) => ruleTitle(o.ruleId)),
    story: {
      stages: [marksOf({}), after(order[order.indexOf(roleQuestion) + 1] ?? roleQuestion), s.marks],
      marks: s.marks,
      applies: s.applies,
      total: s.rules.length,
      tool: "ScreenWise",
      company: "Fjord Talent GmbH",
      quote: QUOTE,
      basis: basisFor(s.flow, "6-2").find((b) => b.quote)!,
      source,
      title: ruleTitle("6-2"),
      from: open.appliesFrom ?? "",
      tasks: tasksOf(s.flow, s.result, today)
        .slice(0, 5)
        .map(({ title, due, who, lane }) => ({ title, due, who, lane })),
      vendor: checklistOf(s.flow, s.result)
        .lists[0]!.items.slice(0, 2)
        .map((i) => i.text),
      picks: sortRules(s.rules)
        .filter((o) => o.verdict === "applies")
        .map((o) => ({ title: ruleTitle(o.ruleId), article: sourceOf(o)?.label ?? "" })),
    },
  };
}
