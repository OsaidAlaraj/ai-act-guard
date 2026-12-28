import {
  FULL_SCENARIOS,
  LEGAL_CONTENT_VERSION,
  PAGE_FACTS,
  evaluateFullRules,
  findBannedWording,
  runFull,
} from "@aag/engine";
import { describe, expect, it } from "vitest";
import { provision, restore } from "../../lib/flow";
import {
  GLOSS_TERMS,
  basisFor,
  countedRules,
  cut,
  firstSelected,
  glossFor,
  headline,
  laneOf,
  openingRule,
  sharedOpening,
  sortRules,
  sourceOf,
  splitGlossed,
  tasksOf,
} from "./model";

const H1 = FULL_SCENARIOS[0]!;
const flowOf = (facts: Record<string, string>, hints: object[] = []) =>
  restore(
    JSON.stringify({
      started: true,
      tool: "Sample Screener",
      company: "Invented Ltd",
      answers: facts,
      order: runFull(facts).questionsAsked,
      hints,
    }),
  );

describe("headline and order", () => {
  const { result } = runFull(H1.facts);
  const rules = countedRules(result);

  it("counts the engine's rules, not a fixed number, and leaves the scope sentence out", () => {
    const applies = rules.filter((o) => o.verdict === "applies").length;
    expect(rules.length).toBe(result.obligations.length - 1);
    expect(headline(rules, "Sample Screener")).toBe(
      `${applies} of ${rules.length} rules apply to Sample Screener.`,
    );
    expect(findBannedWording(headline(rules, "X"))).toEqual([]);
  });

  it("lists what applies first, then what is open, then what does not", () => {
    const order = sortRules(rules).map((o) => o.verdict);
    const rank = { applies: 0, "cannot-tell": 1, "does-not-apply": 2 } as const;
    expect(order.map((v) => rank[v])).toEqual([...order.map((v) => rank[v])].sort());
    expect(sortRules(rules)).toHaveLength(rules.length);
    expect(firstSelected(rules)).toBe(sortRules(rules)[0]!.ruleId);
  });
});

describe("what a rule rests on", () => {
  it("names exactly the answers whose removal changes the rule, found by the engine", () => {
    const flow = flowOf(H1.facts);
    const art26 = evaluateFullRules(flow.answers).find((o) => o.ruleId === "Art26")!;
    const basis = basisFor(flow, art26.ruleId);
    expect(basis.length).toBeGreaterThan(0);
    for (const b of basis) {
      const rest = Object.fromEntries(Object.entries(flow.answers).filter(([k]) => k !== b.factId));
      const before = evaluateFullRules(rest).find((o) => o.ruleId === "Art26")!;
      expect(before.reason !== art26.reason || before.verdict !== art26.verdict).toBe(true);
    }
    // The neighbour that must not be named: an answer the rule ignores.
    const named = new Set(basis.map((b) => b.factId));
    const ignored = Object.keys(flow.answers).filter((id) => !named.has(id));
    expect(ignored.length).toBeGreaterThan(0);
  });

  it("attaches the page's words only to an answer that came from the page and was kept", () => {
    const flow = flowOf(H1.facts);
    const art26 = evaluateFullRules(flow.answers).find((o) => o.ruleId === "Art26")!;
    // A page can only suggest the facts it can read (PAGE_FACTS); the rule rests on one of them.
    const first = basisFor(flow, art26.ruleId).find((b) =>
      PAGE_FACTS.some((p) => p.id === b.factId),
    )!;
    const value = flow.answers[first.factId]!;
    const withHint = flowOf(H1.facts, [
      { factId: first.factId, value, quote: "Ranks every applicant from 1 to 100" },
    ]);
    expect(basisFor(withHint, art26.ruleId).find((b) => b.factId === first.factId)?.quote).toBe(
      "Ranks every applicant from 1 to 100",
    );
    expect(basisFor(flow, art26.ruleId).every((b) => b.quote === undefined)).toBe(true);
  });
});

describe("what the rule says", () => {
  const obligations = runFull(H1.facts).result.obligations;

  it("comes from the knowledge base, with its version and its binding label", () => {
    const art26 = obligations.find((o) => o.ruleId === "Art26")!;
    const source = sourceOf(art26)!;
    const p = provision(art26.citations.find((id) => provision(id))!)!;
    expect(source.id).toBe(p.id);
    expect(source.binding).toBe(p.binding);
    expect(source.version).toBe(LEGAL_CONTENT_VERSION);
    expect(p.text.startsWith(source.excerpt!.replace(/…$/, ""))).toBe(true);
  });

  it("never prints banned wording, for any rule of any scenario", () => {
    for (const scenario of FULL_SCENARIOS) {
      for (const o of runFull(scenario.facts).result.obligations) {
        const s = sourceOf(o);
        expect(findBannedWording([s?.excerpt, s?.label].join(" ")), o.ruleId).toEqual([]);
      }
    }
  });

  it("cuts long text at a sentence or word, and leaves short text whole", () => {
    expect(cut("One. Two.")).toBe("One. Two.");
    const long = `${"word ".repeat(100)}end`;
    expect(cut(long, 50).length).toBeLessThanOrEqual(51);
    expect(cut(long, 50).endsWith("…")).toBe(true);
  });
});

describe("gloss", () => {
  it("covers every listed term from a provision that exists in the knowledge base", () => {
    for (const { term, provisionId } of GLOSS_TERMS) {
      expect(provision(provisionId), term).toBeDefined();
      const g = glossFor(term);
      expect(g?.text.length, term).toBeGreaterThan(10);
      expect(findBannedWording(g!.text), term).toEqual([]);
    }
  });

  it("glosses a term once, where it first appears, keeping the person's own casing", () => {
    const parts = splitGlossed("The Deployer must tell the deployer’s staff. A provider acts.");
    const glossed = parts.filter((p) => typeof p !== "string").map((p) => p.term);
    expect(glossed).toEqual(["Deployer", "provider"]);
    expect(parts.map((p) => (typeof p === "string" ? p : p.term)).join("")).toBe(
      "The Deployer must tell the deployer’s staff. A provider acts.",
    );
  });

  it("prefers the longer term: 'general-purpose AI model' is not split at 'AI system' or 'provider'", () => {
    const parts = splitGlossed("A general-purpose AI model is covered.");
    expect(parts.filter((p) => typeof p !== "string").map((p) => p.term)).toEqual([
      "general-purpose AI model",
    ]);
  });
});

describe("to do", () => {
  it("puts a dated step in the lane its date falls in", () => {
    const today = new Date("2026-12-19T00:00:00Z");
    expect(laneOf("Now", today).lane).toBe("Now");
    expect(laneOf("By 2027-08-02", today)).toEqual({
      lane: "Next 12 months",
      due: "By 2 August 2027",
    });
    expect(laneOf("By 2028-08-02", today).lane).toBe("Later");
  });

  it("reads the steps from the report's own next-steps section", () => {
    const flow = flowOf(H1.facts);
    const tasks = tasksOf(flow, runFull(flow.answers).result, new Date("2026-12-19T00:00:00Z"));
    expect(tasks.length).toBeGreaterThan(0);
    for (const t of tasks) expect(t.title.length).toBeGreaterThan(0);
    expect(findBannedWording(tasks.map((t) => t.title + t.because).join(" "))).toEqual([]);
  });
});

// F-01, F-38: a tool the Act does not cover opens on the reason why, not on an unrelated rule.
describe.each([
  ["no EU link", { usesAi: "yes", euLink: "no" }, "no link to the EU"],
  [
    "military use only",
    { usesAi: "yes", euLink: "yes", scopeExclusion: "military" },
    "Article 2(3)",
  ],
])("the evidence opened first with %s", (_name, answers, why) => {
  const obligations = evaluateFullRules(answers);

  it("is the scope finding, with its own reason", () => {
    const opened = obligations.find((o) => o.ruleId === openingRule({ obligations }))!;
    expect(opened.ruleId).toBe("2-scope");
    expect(opened.reason).toContain(why);
  });
});

describe("the evidence opened first for a covered tool", () => {
  it("is the first counted rule", () => {
    const obligations = evaluateFullRules({ usesAi: "yes", euLink: "yes" });
    expect(openingRule({ obligations })).toBe(firstSelected(countedRules({ obligations })));
  });
});

// F-50: a sentence many open rules share is said once, above them.
describe("sharedOpening", () => {
  const rule = (reason: string) => ({ reason }) as never;

  it("is the first sentence three or more reasons start with, and how many", () => {
    const reasons = ["Wait. A.", "Wait. B.", "Wait. C.", "Other. D."];
    expect(sharedOpening(reasons.map(rule))).toEqual({ sentence: "Wait.", count: 3 });
    expect(sharedOpening(reasons.slice(2).map(rule))).toBeUndefined();
  });
});
