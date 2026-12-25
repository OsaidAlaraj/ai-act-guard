// T-052 part 2: the provisions the tool did not assess before. Every answer set is invented.
import { describe, expect, it } from "vitest";
import { PROVISIONS_2026_11 } from "../knowledge/aia-2026-11";
import { findBannedWording } from "../legal-test";
import { blockText, buildReport, tasksFor } from "../report";
import { clearRankingCaches, runFull } from "./assessment";
import { FULL_FACTS } from "./facts";
import { FULL_RULES, evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";
import { randomAnswers } from "./testing";

type Answers = Record<string, string>;
const facts = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!.facts as Answers;
const verdict = (answers: Answers, id: string) =>
  evaluateFullRules(answers).find((o) => o.ruleId === id)!;
const kb = new Map(PROVISIONS_2026_11.map((p) => [p.id, p]));

describe("Article 22: the authorised representative of a provider outside the EU", () => {
  const outside = facts("H12");
  it("applies to a high-risk provider established outside the EU, from 2 December 2027", () => {
    const found = verdict(outside, "Art22");
    expect(found.verdict).toBe("applies");
    expect(found.appliesFrom).toBe("2027-12-02");
    expect(found.citations).toEqual(expect.arrayContaining(["AIA-Art22", "AIA-Art3-5"]));
  });
  it("does not apply to a provider established in the EU", () => {
    const found = verdict({ ...outside, providerBase: "eu" }, "Art22");
    expect(found.verdict).toBe("does-not-apply");
    expect(found.reason).toContain("established in the EU");
  });
  it("stays open until the provider says where it is established", () => {
    const { providerBase: _gone, ...rest } = outside;
    const found = verdict({ ...rest }, "Art22");
    expect(found.verdict).toBe("cannot-tell");
    expect(found.missingFacts).toContain("providerBase");
  });
  it("asks a buyer's vendor where it is established and who represents it", () => {
    const deployer = { ...facts("H13"), supplyRole: "no" };
    expect(verdict(deployer, "Art22").vendorQuestion).toMatch(/authorised representative/);
  });
  it("does not apply to a tool that is not high-risk", () => {
    const low = { ...outside, hiringUse: "no", taskType: "none" };
    expect(verdict(low, "Art22").verdict).toBe("does-not-apply");
  });
});

describe("Articles 23 and 24: importers and distributors", () => {
  it("applies to an importer, and only an importer", () => {
    const found = verdict(facts("H13"), "Art23");
    expect(found.verdict).toBe("applies");
    expect(found.appliesFrom).toBe("2027-12-02");
    expect(found.appliesTo).toBe("importer");
    expect(verdict(facts("H13"), "Art24").verdict).toBe("does-not-apply");
    expect(verdict({ ...facts("H13"), supplyRole: "no" }, "Art23").verdict).toBe("does-not-apply");
  });
  it("applies to a distributor, and only a distributor", () => {
    const found = verdict(facts("H14"), "Art24");
    expect(found.verdict).toBe("applies");
    expect(found.appliesTo).toBe("distributor");
    expect(verdict(facts("H14"), "Art23").verdict).toBe("does-not-apply");
  });
  it("is not asked of the maker of the tool", () => {
    const maker = { ...facts("H12"), supplyRole: "importer" };
    expect(verdict(maker, "Art23").verdict).toBe("does-not-apply");
  });
  it("stays open until the firm says whether it imports or resells", () => {
    const { supplyRole: _gone, ...rest } = facts("H13");
    const found = verdict(rest, "Art23");
    expect(found.verdict).toBe("cannot-tell");
    expect(found.missingFacts).toContain("supplyRole");
  });
  it("asks a distributor's supplier for the marking, declaration and instructions", () => {
    const found = verdict(facts("H14"), "Art24");
    expect(found.vendorQuestion ?? "").toMatch(/marking the Act requires/);
    expect(verdict({ ...facts("H14"), supplyRole: "no" }, "Art24").vendorQuestion).toMatch(
      /Article 24/,
    );
  });
  it("asks an importer for the provider's papers", () => {
    const found = verdict(facts("H13"), "Art23");
    expect(found.vendorQuestion ?? "").toMatch(/written declaration the Act requires/);
  });
});

describe("Article 54: the representative of a general-purpose model provider outside the EU", () => {
  it("applies to a provider outside the EU, from 2 August 2025, and not to one inside", () => {
    const outside = verdict(facts("H15"), "Art54");
    expect(outside.verdict).toBe("applies");
    expect(outside.appliesFrom).toBe("2025-08-02");
    expect(verdict({ ...facts("H15"), providerBase: "eu" }, "Art54").verdict).toBe(
      "does-not-apply",
    );
  });
  it("is separate from Article 53 and does not apply to a tool that is no model", () => {
    expect(verdict(facts("H15"), "Art53").verdict).toBe("applies");
    expect(verdict({ ...facts("H15"), gpaiModel: "no" }, "Art54").verdict).toBe("does-not-apply");
  });
});

describe("Article 60: testing in real-world conditions", () => {
  it("applies to a high-risk provider that tests with real people, from 2 August 2026", () => {
    const found = verdict(facts("H12"), "Art60");
    expect(found.verdict).toBe("applies");
    expect(found.appliesFrom).toBe("2026-08-02");
    expect(found.citations).toEqual(expect.arrayContaining(["AIA-Art60", "AIA-Art61"]));
  });
  it("does not apply when no such test is run", () => {
    expect(verdict({ ...facts("H12"), realWorldTest: "no" }, "Art60").verdict).toBe(
      "does-not-apply",
    );
  });
  it("stays open until the provider says whether it tests", () => {
    const { realWorldTest: _gone, ...rest } = facts("H12");
    expect(verdict(rest, "Art60").missingFacts).toContain("realWorldTest");
  });
  it("is the provider's duty, not a deployer's", () => {
    const deployer = { ...facts("H13"), supplyRole: "no", realWorldTest: "yes" };
    expect(verdict(deployer, "Art60").verdict).toBe("does-not-apply");
  });
});

describe("Article 85 is cited, in the report's small print", () => {
  it("names the right to complain and the rights of affected people", () => {
    const s = FULL_SCENARIOS[0]!;
    const sections = buildReport({
      company: "Northstar",
      tool: "Screener",
      link: "",
      answers: s.facts,
      hints: [],
      disagreed: [],
      model: "",
      result: runFull(s.facts).result,
      date: "2026-12-14",
      ruleTitle: (rule) => `Rule ${rule}`,
    });
    const sources = sections
      .flatMap((x) => x.blocks)
      .flatMap((b) => (b.type === "item" ? (b.sources ?? []) : []));
    expect(sources).toEqual(expect.arrayContaining(["AIA-Art85", "AIA-Art87"]));
  });
});

describe("every rule: plain words, source, and date", () => {
  it("has a next step with who, what and effort for every rule, in every role", () => {
    // The domain is FULL_RULES: a rule added or renamed without a task fails here. No exclusions.
    for (const rule of FULL_RULES)
      for (const role of ["provider", "deployer", "both", "unknown"] as const) {
        const [who, task, effort] = tasksFor(rule.id, role);
        expect(who.length, `${rule.id} who`).toBeGreaterThanOrEqual(2);
        expect(task.length, `${rule.id} task`).toBeGreaterThan(20);
        expect(effort.length, `${rule.id} effort`).toBeGreaterThanOrEqual(2);
        expect(findBannedWording(`${who} ${task} ${effort}`), `${rule.id} ${role}`).toEqual([]);
      }
  });

  it("gives every rule that applies a role, a date, and a binding source", () => {
    const seen = new Set<string>();
    for (const s of FULL_SCENARIOS)
      for (const o of runFull(s.facts).result.obligations) {
        if (o.verdict !== "applies" || seen.has(o.ruleId)) continue;
        seen.add(o.ruleId);
        if (o.ruleId !== "2-scope") expect(o.appliesFrom, o.ruleId).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(
          o.citations.some((id) => kb.get(id)?.binding),
          o.ruleId,
        ).toBe(true);
      }
    for (const id of ["Art22", "Art23", "Art24", "Art54", "Art60"] as const) {
      expect(seen.has(id), id).toBe(true);
      expect(FULL_RULES.find((r) => r.id === id)!.appliesTo, id).toBeDefined();
    }
  });

  it("puts what would change each new rule's verdict in the report", () => {
    const text = (id: string) => {
      const s = FULL_SCENARIOS.find((x) => x.id === id)!;
      const sections = buildReport({
        company: "Northstar",
        tool: "Screener",
        link: "",
        answers: s.facts,
        hints: [],
        disagreed: [],
        model: "",
        result: runFull(s.facts).result,
        date: "2026-12-14",
        ruleTitle: (rule) => rule,
      });
      return JSON.stringify(sections.find((x) => x.id === "changes")!.blocks);
    };
    expect(text("H12")).toContain("Art22");
    expect(text("H12")).toContain("Art60");
    expect(text("H13")).toContain("Art23");
    expect(text("H14")).toContain("Art24");
    expect(text("H15")).toContain("Art54");
  });

  it("cites only provisions in the knowledge base, each with a source link and a binding flag", () => {
    for (const rule of FULL_RULES)
      for (const id of rule.provisionIds) {
        const provision = kb.get(id);
        expect(provision, `${rule.id} cites ${id}`).toBeDefined();
        expect(provision!.sourceUrl, id).toMatch(/^https?:\/\//);
        expect(typeof provision!.binding, id).toBe("boolean");
      }
  });

  it("uses no banned wording in any reason, vendor question, task, report block or title", () => {
    const texts = new Set<string>();
    const sets: Answers[] = [
      ...FULL_SCENARIOS.map((s) => ({ ...s.facts }) as Answers),
      ...randomAnswers(40),
    ];
    for (const answers of sets) {
      const result = runFull(answers).result;
      for (const o of result.obligations) {
        texts.add(o.reason);
        if (o.vendorQuestion) texts.add(o.vendorQuestion);
      }
      // The rendered report: next steps, small print (Arts 85 and 87), penalties, everything.
      for (const section of buildReport({
        company: "Northstar",
        tool: "Screener",
        link: "",
        answers,
        hints: [],
        disagreed: [],
        model: "",
        result,
        date: "2026-12-14",
        ruleTitle: (rule) => rule,
      })) {
        texts.add(section.title);
        for (const block of section.blocks) {
          if (block.type === "item") {
            texts.add(block.heading);
            for (const line of block.lines) texts.add(line);
          } else texts.add(blockText(block));
        }
      }
    }
    for (const s of FULL_SCENARIOS)
      for (const fact of FULL_FACTS)
        for (const option of fact.options)
          for (const o of evaluateFullRules({ ...s.facts, [fact.id]: option.value } as Answers)) {
            texts.add(o.reason);
            if (o.vendorQuestion) texts.add(o.vendorQuestion);
          }
    expect(texts.size).toBeGreaterThan(200);
    for (const text of texts) expect(findBannedWording(text), text).toEqual([]);
  }, 120_000);

  it("phrases the declaration and the marking as the Act requires them, never by their trade names", () => {
    const all = new Set<string>();
    for (const s of FULL_SCENARIOS)
      for (const o of runFull(s.facts).result.obligations) {
        all.add(o.reason);
        if (o.vendorQuestion) all.add(o.vendorQuestion);
      }
    const joined = [...all].join("\n");
    expect(joined).toContain("the written declaration the Act requires");
    expect(joined).toContain("the marking the Act requires");
    expect(joined).not.toMatch(/declaration of conformity|\bCE\b/i);
  });
});

describe("review findings on the new rules (T-052)", () => {
  it("Art54: an open-source model is exempt only if its parts are public, so it stays open", () => {
    const found = verdict({ ...facts("H15"), scopeExclusion: "opensource" }, "Art54");
    expect(found.verdict).toBe("cannot-tell");
    expect(found.reason).toContain("Article 54(6)");
    expect(verdict(facts("H15"), "Art54").verdict).toBe("applies");
  });

  it("Art23/24: a firm that made the tool and uses it (role both) is not its own importer", () => {
    const maker = { ...facts("H13"), role: "both", supplyRole: "importer" };
    expect(verdict(maker, "Art23").verdict).toBe("does-not-apply");
    expect(verdict({ ...maker, supplyRole: "distributor" }, "Art24").verdict).toBe(
      "does-not-apply",
    );
  });

  it("a Section B product is not asked the new questions: its duties do not reach it", () => {
    const b = {
      ...facts("H12"),
      hiringUse: "no",
      otherAnnexIII: "product",
      productRoute: "third-party",
      productSection: "b",
    } as Answers;
    delete b.taskType;
    delete b.providerBase;
    expect(verdict(b, "Art22").verdict).toBe("does-not-apply");
    expect(verdict(b, "Art22").reason).toContain("Article 2(2)");
    expect(runFull({ ...b, providerBase: "outside" }).questionsAsked).not.toContain("providerBase");
  });

  it("Art60 keeps the registration, tacit-approval and representative conditions", () => {
    const reason = verdict(facts("H12"), "Art60").reason;
    expect(reason).toContain("secure non-public section");
    expect(reason).toContain("where national law provides for tacit approval");
    expect(reason).toContain("legal representative in the Union");
  });

  it("Art24 names the quality management system check and who is told of a risk", () => {
    const reason = verdict(facts("H14"), "Art24").reason;
    expect(reason).toContain("quality management system");
    expect(reason).toContain("tell the provider or importer and the authorities");
  });
});

describe("oracles that must be able to fail (adversary round)", () => {
  // Law text is copied by script; these quotes are what the official consolidated text says, so a
  // changed word ("shall" to "may") in a copied entry shows up here.
  it.each([
    [
      "AIA-Art22",
      "providers established in third countries shall, by written mandate, appoint an authorised representative which is established in the Union",
    ],
    [
      "AIA-Art23",
      "importers shall ensure that the system is in conformity with this Regulation by verifying that",
    ],
    ["AIA-Art24", "distributors shall verify that it bears the required CE marking"],
    [
      "AIA-Art60",
      "may be conducted by providers or prospective providers of high-risk AI systems listed in Annex III",
    ],
    [
      "AIA-Art85",
      "any natural or legal person having grounds to consider that there has been an infringement",
    ],
    [
      "AIA-Art8",
      "High-risk AI systems shall comply with the requirements laid down in this Section",
    ],
    [
      "AIA-Art63",
      "SMEs, including start-ups, may comply with certain elements of the quality management system required by Article 17",
    ],
  ])("%s says what the official text says", (id, quote) => {
    expect(kb.get(id)!.text).toContain(quote);
  });

  it("names Article 85 in the small print itself, not only on another rule", () => {
    const s = FULL_SCENARIOS[0]!;
    const sections = buildReport({
      company: "Northstar",
      tool: "Screener",
      link: "",
      answers: s.facts,
      hints: [],
      disagreed: [],
      model: "",
      result: runFull(s.facts).result,
      date: "2026-12-14",
      ruleTitle: (rule) => `Rule ${rule}`,
    });
    const small = sections.find((x) => x.id === "smallprint")!;
    const sources = small.blocks.flatMap((b) => (b.type === "item" ? (b.sources ?? []) : []));
    expect(sources).toEqual(expect.arrayContaining(["AIA-Art85", "AIA-Art87"]));
  });
});

describe("remembered answers do not change a verdict", () => {
  it("gives the same questions and verdicts with the caches warm or cold, in any order", () => {
    const run = (s: (typeof FULL_SCENARIOS)[number]) => {
      const r = runFull(s.facts);
      return JSON.stringify([
        r.questionsAsked,
        r.result.obligations.map((o) => [o.ruleId, o.verdict]),
      ]);
    };
    const warm = FULL_SCENARIOS.map(run);
    clearRankingCaches();
    const cold = [...FULL_SCENARIOS].reverse().map(run).reverse();
    expect(cold).toEqual(warm);
  }, 120_000);
});
