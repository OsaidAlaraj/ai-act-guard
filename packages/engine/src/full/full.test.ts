// T-003 C1, C2, C5: the full track (Art. 5, role, Annex III, Art. 6(3), Art. 50, Art. 4, duties).
import { describe, expect, it } from "vitest";
import { compareExtractions } from "../extraction";
import { FACTS, type Answers } from "../facts";
import { LEGAL_CONTENT_VERSION, PROVISIONS_2026_11 } from "../knowledge/aia-2026-11";
import { createInMemoryKnowledge } from "../knowledge/in-memory";
import { LEGAL_TEST_STEPS, findBannedWording } from "../legal-test";
import { RULES } from "../rules";
import { nextFullStep, runFull } from "./assessment";
import { FULL_FACTS } from "./facts";
import { FULL_RULES, evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";
import { randomAnswers } from "./testing";

const byId = new Map(PROVISIONS_2026_11.map((p) => [p.id, p]));
const run = (id: string) => {
  const scenario = FULL_SCENARIOS.find((s) => s.id === id);
  if (!scenario) throw new Error(`${id} missing`);
  return { scenario, ...runFull(scenario.facts) };
};
const SAMPLES = randomAnswers(800);

describe("C1: citations and steps", () => {
  it("every rule cites provisions that resolve, at least one of them binding", async () => {
    const kb = createInMemoryKnowledge(PROVISIONS_2026_11, LEGAL_CONTENT_VERSION);
    for (const rule of FULL_RULES) {
      for (const id of rule.provisionIds)
        expect(await kb.getProvision(id), `${rule.id} ${id}`).toBeDefined();
      expect(
        rule.provisionIds.some((id) => byId.get(id)?.binding),
        rule.id,
      ).toBe(true);
    }
  });

  it("every Article a question's explanation cites is in the knowledge base", () => {
    let refs = 0;
    for (const fact of FULL_FACTS) {
      for (const [, article] of fact.why.matchAll(/Article (\d+)/g)) {
        refs += 1;
        const found = [...byId.keys()].some(
          (id) => id === `AIA-Art${article}` || id.startsWith(`AIA-Art${article}-`),
        );
        expect(found, `${fact.id} cites Article ${article}`).toBe(true);
      }
    }
    expect(refs).toBeGreaterThan(15);
  });

  it("assesses every step in LEGAL_TEST_STEPS", () => {
    const { result } = run("H1");
    expect(result.steps).toEqual(LEGAL_TEST_STEPS.map((step) => ({ step, status: "assessed" })));
  });

  it("includes every transparency-track fact and rule", () => {
    const facts = new Set(FULL_FACTS.map((f) => f.id));
    const rules = new Set<string>(FULL_RULES.map((r) => r.id));
    for (const { id } of FACTS) expect(facts, id).toContain(id);
    for (const { id } of RULES) expect(rules, id).toContain(id);
  });

  it("screens every prohibited practice in Article 5(1)", () => {
    const art5 = PROVISIONS_2026_11.filter((p) => p.id.startsWith("AIA-Art5-1-")).map((p) => p.id);
    expect(art5.length).toBe(10);
    const cited = new Set(
      FULL_RULES.filter((r) => r.step === "prohibited").flatMap((r) => r.provisionIds),
    );
    for (const id of art5) expect(cited, id).toContain(id);
  });

  it("dates every result from a provision the rule cites", () => {
    let dated = 0;
    for (const answers of SAMPLES) {
      for (const o of evaluateFullRules(answers)) {
        if (!o.appliesFrom) continue;
        dated += 1;
        // Art. 111(4) states its date only in its text (same exclusion as rules.test.ts).
        if (o.ruleId === "50-2" && o.appliesFrom === "2026-12-02") continue;
        if (o.appliesFrom === "2030-08-02") {
          expect(byId.get("AIA-Art111-2")?.text).toContain("by 2 August 2030");
          expect(o.citations).toContain("AIA-Art111-2");
          continue;
        }
        expect(
          o.citations.map((id) => byId.get(id)?.appliesFrom),
          `${o.ruleId} ${o.appliesFrom}`,
        ).toContain(o.appliesFrom);
      }
    }
    expect(dated).toBeGreaterThan(200);
  });
});

describe("C2: hiring scenarios per role", () => {
  it.each(FULL_SCENARIOS)("$id: $title", (scenario) => {
    const { result, questionsAsked } = runFull(scenario.facts);
    // The scripted answers are exactly the questions the engine asks; their order is the engine's.
    expect([...questionsAsked].sort()).toEqual(Object.keys(scenario.facts).sort());
    expect(result.role).toBe(scenario.role);
    const applying = result.obligations.filter((o) => o.verdict === "applies").map((o) => o.ruleId);
    const open = result.obligations.filter((o) => o.verdict === "cannot-tell").map((o) => o.ruleId);
    expect(applying).toEqual(scenario.applies);
    expect(open).toEqual(scenario.cannotTell);
    expect(result.review.level).toBe(scenario.review);
  });

  it("gives Annex III duties the post-Omnibus date", () => {
    const art26 = run("H1").result.obligations.find((o) => o.ruleId === "Art26");
    expect(art26?.appliesFrom).toBe("2027-12-02");
  });

  it("tells a deployer what to ask the vendor", () => {
    const art9 = run("H1").result.obligations.find((o) => o.ruleId === "Art9");
    expect(art9?.verdict).toBe("does-not-apply");
    expect(art9?.vendorQuestion?.length ?? 0).toBeGreaterThan(20);
  });
});

describe("C5: provider questions, confidence, memo, wording", () => {
  const EXTRAS = ["publicCustomers", "trainsModels"];

  it("asks providers the extra product questions, and deployers never", () => {
    expect(run("H3").questionsAsked).toEqual(expect.arrayContaining(EXTRAS));
    for (const id of EXTRAS) expect(run("H1").questionsAsked, id).not.toContain(id);
  });

  it("states the Article 111(2) effect for a tool already on the market", () => {
    const art16 = run("H3").result.obligations.find((o) => o.ruleId === "Art16");
    expect(art16?.reason).toMatch(/111\(2\)/);
    expect(art16?.confidence.level).toBe("medium");
  });

  it("puts a confidence with a reason on every finding, never a number", () => {
    for (const answers of SAMPLES.slice(0, 500)) {
      for (const o of evaluateFullRules(answers)) {
        expect(["high", "medium", "low"]).toContain(o.confidence.level);
        expect(o.confidence.reason.length).toBeGreaterThan(20);
        expect(o.confidence.reason).not.toMatch(/\d+ ?%/);
        if (o.verdict === "cannot-tell") expect(o.confidence.level).toBe("low");
      }
    }
  });

  it("walks the memo in the legal test's order, with each fact's evidence", () => {
    const { result } = run("H1");
    expect(result.memo.steps.map((s) => s.step)).toEqual([...LEGAL_TEST_STEPS]);
    expect(result.memo.facts.map((f) => f.factId)).toEqual(Object.keys(run("H1").scenario.facts));
    for (const fact of result.memo.facts) expect(fact.evidence).toBe("your answer");
    expect(result.memo.escalations).toEqual(result.review.fired);
  });

  it("has no banned wording in any question, finding or escalation", () => {
    const texts: string[] = [];
    for (const f of FULL_FACTS) texts.push(f.question, f.why, ...f.options.map((o) => o.label));
    for (const answers of SAMPLES) {
      for (const o of evaluateFullRules(answers)) {
        texts.push(o.reason, o.confidence.reason, o.vendorQuestion ?? "");
      }
    }
    for (const p of PROVISIONS_2026_11) if (!p.binding) texts.push(p.title, p.text);
    for (const text of new Set(texts)) expect(findBannedWording(text), text).toEqual([]);
  });

  it("offers 'I don't know' on every question and asks the legal test's steps in order", () => {
    const order = FULL_FACTS.map((f) => LEGAL_TEST_STEPS.indexOf(f.step));
    const stepOf = new Map(FULL_FACTS.map((f, i) => [f.id, order[i]!]));
    for (const fact of FULL_FACTS)
      expect(
        fact.options.map((o) => o.value),
        fact.id,
      ).toContain("unknown");
    for (const sample of SAMPLES.slice(0, 40)) {
      const asked: number[] = [];
      const answers: Record<string, string> = {};
      for (let step = nextFullStep(answers); step.kind === "question";) {
        asked.push(stepOf.get(step.fact.id)!);
        answers[step.fact.id] = sample[step.fact.id] ?? "unknown";
        step = nextFullStep(answers);
      }
      expect(asked).toEqual([...asked].sort((a, b) => a - b));
    }
  });

  it("guidance includes the three Commission guidelines, the high-risk one marked draft", () => {
    for (const id of ["EC-GPP-2025", "EC-GAISD-2025", "EC-GHRD-2026"])
      expect(byId.get(id)?.binding, id).toBe(false);
    expect(byId.get("EC-GHRD-2026")?.title).toMatch(/draft/i);
  });

  it("compares three extraction runs and drops the facts that disagree (adr-005)", () => {
    const runs: Answers[] = [
      { usesAi: "yes", hiringUse: "recruitment", profiling: "yes" },
      { usesAi: "yes", hiringUse: "recruitment" },
      { usesAi: "yes", hiringUse: "both" },
    ];
    // A run that leaves a fact out drops the suggestion; only different values disagree.
    expect(compareExtractions(runs)).toEqual({
      agreed: { usesAi: "yes" },
      disagreed: ["hiringUse"],
    });
  });

  it("refuses to compare anything but three runs", () => {
    expect(() => compareExtractions([{ usesAi: "yes" }])).toThrow();
  });
});

describe("review findings (T-003)", () => {
  const onMarket = {
    usesAi: "yes",
    euLink: "yes",
    hiringUse: "recruitment",
    taskType: "material",
    onMarketHighRisk: "yes-unchanged",
  };
  const find = (answers: Answers, id: string) =>
    evaluateFullRules(answers).find((o) => o.ruleId === id);

  it.each([
    { role: "provider", fact: "publicCustomers", id: "Art16" },
    { role: "deployer", fact: "publicSector", id: "Art26" },
  ])("keeps the 2030 date open when $fact is unknown", ({ role, fact, id }) => {
    const duty = find({ ...onMarket, role, [fact]: "unknown" }, id);
    expect(duty?.missingFacts).toContain(fact);
    expect(duty?.reason).toMatch(/2 August 2030/);
  });

  it("says the date is open when it is unknown whether the tool is on the market", () => {
    const duty = find({ ...onMarket, role: "provider", onMarketHighRisk: "unknown" }, "Art16");
    expect(duty?.missingFacts).toContain("onMarketHighRisk");
  });

  it("never calls a deployer the provider of a tool that is not high-risk", () => {
    const answers = {
      usesAi: "yes",
      euLink: "yes",
      role: "deployer",
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      taskType: "narrow",
      profiling: "no",
      changedTool: "purpose",
    };
    expect(find(answers, "6-4")?.verdict).toBe("does-not-apply");
  });

  it("keeps the Article 6(3) exception open while other high-risk areas are unknown", () => {
    const answers = {
      usesAi: "yes",
      euLink: "yes",
      role: "provider",
      hiringUse: "recruitment",
      otherAnnexIII: "unknown",
      taskType: "narrow",
      profiling: "no",
    };
    expect(find(answers, "6-2")?.verdict).toBe("cannot-tell");
  });

  it("orders its questions by the legal test's steps", () => {
    const positions = FULL_FACTS.map((f) => LEGAL_TEST_STEPS.indexOf(f.step));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("treats 'not an AI system' as a point of judgement", () => {
    expect(find({ usesAi: "no" }, "6-2")?.confidence.level).toBe("medium");
  });
});

describe("legal review findings (T-003)", () => {
  const hiring = {
    usesAi: "yes",
    euLink: "yes",
    hiringUse: "recruitment",
    otherAnnexIII: "no",
    taskType: "material",
  };
  const find = (answers: Answers, id: string) =>
    evaluateFullRules({ ...hiring, ...answers }).find((o) => o.ruleId === id);

  it("cannot tell for an unchanged tool already on the market (Art. 111(2))", () => {
    const duty = find(
      { role: "provider", onMarketHighRisk: "yes-unchanged", publicCustomers: "no" },
      "Art16",
    );
    expect(duty?.verdict).toBe("cannot-tell");
    expect(duty?.missingFacts).toEqual([]);
    expect(duty?.variant).toBe("lawyer-2027");
    expect(duty?.appliesFrom).toBeUndefined();
  });

  it("dates an unchanged tool for public authorities from 2 August 2030", () => {
    const duty = find(
      { role: "provider", onMarketHighRisk: "yes-unchanged", publicCustomers: "yes" },
      "Art16",
    );
    expect(duty?.verdict).toBe("applies");
    expect(duty?.appliesFrom).toBe("2030-08-02");
  });

  it("dates Article 6(1) / Annex I from 2 August 2028", () => {
    expect(byId.get("AIA-Art6-1")?.appliesFrom).toBe("2028-08-02");
  });

  it("asks the vendor about hiring duties only when the tool is high-risk", () => {
    const answers = { role: "deployer", changedTool: "" };
    expect(find({ ...answers, hiringUse: "no" }, "Art9")?.vendorQuestion).toBeUndefined();
    expect(find(answers, "Art9")?.vendorQuestion).toBeDefined();
  });

  it("does not let a medical or safety claim close the emotion prohibition", () => {
    const finding = find({ p5Emotion: "medical-safety" }, "5-1-f");
    expect(finding?.verdict).toBe("cannot-tell");
    expect(finding?.reason).toMatch(/narrow/);
  });

  it("describes task allocation as Annex III 4(b) does", () => {
    const fact = FULL_FACTS.find((f) => f.id === "hiringUse");
    const label = fact?.options.find((o) => o.value === "workforce")?.label;
    expect(label).toMatch(/based on individual behaviour or personal traits/);
  });

  it("lists the explanation right, the authorised representative and suspension duties", () => {
    const deployer = { role: "deployer", changedTool: "no", onMarketHighRisk: "no" };
    expect(find(deployer, "Art86")?.verdict).toBe("applies");
    expect(find(deployer, "Art26")?.reason).toMatch(/serious incident/);
    expect(find({ role: "provider", onMarketHighRisk: "no" }, "Art16")?.reason).toMatch(
      /authorised representative/,
    );
  });
});

describe("an answered question is never listed as missing (T-028)", () => {
  it("holds for every scenario, with each answer changed in turn", () => {
    for (const { id, facts: answers } of FULL_SCENARIOS) {
      const variants = FULL_FACTS.flatMap((fact) =>
        fact.options.map((o) => ({ ...answers, [fact.id]: o.value })),
      );
      for (const given of [answers, ...variants]) {
        for (const found of evaluateFullRules(given)) {
          const asked = found.missingFacts.filter((f) => given[f] && given[f] !== "unknown");
          expect(asked, `${id} ${found.ruleId}`).toEqual([]);
        }
      }
    }
  });
});
