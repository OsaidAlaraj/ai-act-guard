// The two sample windows on the front page, worked out by the engine from invented answers, so
// they can only show what a real report shows: the same rules, counts and steps.
import { FULL_SCENARIOS, evaluateFullRules, runFull, type StepVerdict } from "@aag/engine";
import {
  SCOPE_WORDS,
  basisFor,
  countedRules,
  headline,
  oneLine,
  sourceOf,
  sortRules,
  tasksOf,
  type Task,
} from "../components/report/model";
import { restore, ruleTitle } from "../lib/flow";
import { sampleFlow } from "../lib/sample-flow";

const TOOL = "ScreenWise";
const COMPANY = "Fjord Talent GmbH";
const LINK = "https://screenwise.example";
/** The sentence the invented product page "says"; the report shows it beside the rule. */
const QUOTE = "Ranks every applicant from 1 to 100";
/** A firm using a CV screener someone else built: the engine's own reference case. */
const CASE = "H1";
/** The rule the story opens, and the answer its quote belongs to. */
const OPEN_RULE = "6-2";
const QUOTED_FACT = "hiringUse";

export interface StorySample {
  readonly link: string;
  readonly subject: string;
  readonly headline: string;
  readonly scope: string;
  readonly verdicts: readonly StepVerdict[];
  /** How many rules the report has a tab for, and the ones that apply. */
  readonly applies: readonly { readonly title: string; readonly note: string }[];
  readonly evidence: {
    readonly title: string;
    readonly quote: string;
    readonly question: string;
    readonly answer: string;
    readonly source: {
      readonly label: string;
      readonly excerpt: string;
      readonly version: string;
      readonly binding: boolean;
    };
  };
  readonly tasks: readonly Task[];
}

export interface HomeSamples {
  /** One verdict per rule of the sample PDF's report, for the tally on the hero card. */
  readonly heroVerdicts: readonly StepVerdict[];
  readonly story: StorySample;
}

function story(today: Date): StorySample {
  const { facts } = FULL_SCENARIOS.find((s) => s.id === CASE)!;
  const run = runFull(facts);
  const flow = restore(
    JSON.stringify({
      started: true,
      tool: TOOL,
      company: COMPANY,
      link: LINK,
      answers: facts,
      order: run.questionsAsked,
      hints: [{ factId: QUOTED_FACT, value: facts[QUOTED_FACT], quote: QUOTE }],
    }),
  );
  const rules = sortRules(countedRules(run.result));
  const open = rules.find((o) => o.ruleId === OPEN_RULE)!;
  const basis = basisFor(flow, open.ruleId).find((b) => b.quote)!;
  const source = sourceOf(open)!;
  const scope = run.result.obligations.find((o) => o.ruleId === "2-scope")!.verdict;
  return {
    link: LINK,
    subject: `${TOOL} at ${COMPANY}`,
    headline: headline(rules, TOOL),
    scope: SCOPE_WORDS[scope],
    verdicts: rules.map((o) => o.verdict),
    applies: rules
      .filter((o) => o.verdict === "applies")
      .map((o) => ({
        title: ruleTitle(o.ruleId),
        note: o === open ? oneLine(o.reason) : "",
      })),
    evidence: {
      title: ruleTitle(open.ruleId),
      quote: basis.quote!,
      question: basis.question,
      answer: basis.answer,
      source: {
        label: source.label,
        excerpt: source.excerpt!,
        version: source.version,
        binding: source.binding,
      },
    },
    tasks: tasksOf(flow, run.result, today),
  };
}

export function homeSamples(today = new Date()): HomeSamples {
  const hero = countedRules({ obligations: evaluateFullRules(sampleFlow().answers) });
  return { heroVerdicts: hero.map((o) => o.verdict), story: story(today) };
}
