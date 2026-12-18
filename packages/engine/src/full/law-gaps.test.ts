// T-043 step 3: law the tool did not assess before. Every rule cites provisions of the knowledge
// base; every answer set is invented.
import { describe, expect, it } from "vitest";
import { findBannedWording } from "../legal-test";
import { PROVISIONS_2026_11 } from "../knowledge/aia-2026-11";
import { buildReport } from "../report";
import { runFull } from "./assessment";
import { FULL_FACTS } from "./facts";
import { evaluateFullRules, FULL_RULES } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";

const H10 = FULL_SCENARIOS.find((s) => s.id === "H10")!.facts;
const H7 = FULL_SCENARIOS.find((s) => s.id === "H7")!.facts;
const verdict = (answers: Record<string, string>, id: string) =>
  evaluateFullRules(answers).find((o) => o.ruleId === id)!;
const provider = { ...H10, scopeExclusion: "none" };

describe("Article 2: what the Act does not cover", () => {
  it("offers every exclusion the question names, and none the law does not give", () => {
    const fact = FULL_FACTS.find((f) => f.id === "scopeExclusion")!;
    expect(fact.options.map((o) => o.value).sort()).toEqual(
      ["military", "none", "opensource", "personal", "prerelease", "research", "unknown"].sort(),
    );
  });

  it.each([
    ["military", "Article 2(3)"],
    ["research", "Article 2(6)"],
    ["prerelease", "Article 2(8)"],
  ])("a tool used only for %s takes every rule out of scope (%s)", (value, article) => {
    const found = evaluateFullRules({ ...provider, scopeExclusion: value });
    for (const o of found) expect(o.verdict, `${value} ${o.ruleId}`).toBe("does-not-apply");
    expect(found.find((o) => o.ruleId === "2-scope")!.reason).toContain(article);
    expect(found[0]!.citations).toContain("AIA-Art2");
  });

  it("a private person using a tool is outside the Act, but a provider is not", () => {
    const deployer = { ...H7, scopeExclusion: "personal", role: "deployer" };
    expect(verdict(deployer, "Art4").verdict).toBe("does-not-apply");
    expect(verdict({ ...provider, scopeExclusion: "personal" }, "Art9").verdict).toBe("applies");
  });

  it("an open-source tool keeps Articles 5 and 50 and a high-risk tool keeps its duties, but loses Article 4", () => {
    const open = { ...provider, scopeExclusion: "opensource" };
    expect(verdict(open, "Art4").verdict).toBe("does-not-apply");
    expect(verdict(open, "Art4").reason).toContain("Article 2(12)");
    expect(verdict(open, "Art9").verdict).toBe("applies");
    expect(verdict(open, "50-1").verdict).toBe("applies");
  });

  it("claiming an exclusion sends the case to a lawyer; an open-source tool does not on its own", () => {
    const level = (value: string) => runFull({ ...H7, scopeExclusion: value }).result.review.level;
    expect(level("military")).toBe("lawyer");
    expect(level("research")).toBe("lawyer");
    expect(level("none")).toBe("automatic");
    expect(level("opensource")).toBe("automatic");
  });
});

describe("Annex I Section A and Section B", () => {
  const product = {
    ...H10,
    hiringUse: "no",
    otherAnnexIII: "product",
    productRoute: "third-party",
  };
  const without = (a: Record<string, string>) => {
    const copy = { ...a };
    delete copy.annexArea;
    delete copy.taskType;
    return copy;
  };

  it("asks which list the product's law is on, only on the product route", () => {
    const asked = (a: Record<string, string>) => runFull(a).questionsAsked;
    expect(asked({ ...without(product), productSection: "a" })).toContain("productSection");
    expect(asked(H10)).not.toContain("productSection");
  });

  it("Section B products carry only Articles 6(1), 60a and 102 to 112 (Article 2(2))", () => {
    const b = { ...without(product), productSection: "b" };
    expect(verdict(b, "6-2").verdict).toBe("applies");
    expect(verdict(b, "6-2").reason).toContain("Article 2(2)");
    for (const id of ["Art9", "Art16", "Art43", "Art26", "25-1"]) {
      expect(verdict(b, id).verdict, id).toBe("does-not-apply");
    }
    expect(verdict(b, "Art9").reason).toContain("Article 2(2)");
  });

  it("Section A products still go to a lawyer, who also checks Article 2(13)", () => {
    const a = { ...without(product), productSection: "a" };
    expect(verdict(a, "Art9").verdict).toBe("cannot-tell");
    expect(verdict(a, "Art9").reason).toContain("Article 2(13)");
  });

  it("the question names the Section A and Section B products from the Annex itself", () => {
    const help = FULL_FACTS.find((f) => f.id === "productSection")!.help ?? "";
    const annex = PROVISIONS_2026_11.find((p) => p.id === "AIA-AnnexI")!.text.toLowerCase();
    const named = ["toys", "lifts", "medical devices", "machinery", "rail", "marine equipment"];
    for (const word of named) {
      expect(annex, word).toContain(word);
      expect(help.toLowerCase(), word).toContain(word);
    }
  });
});

describe("value chain (Article 25(4)) and small businesses", () => {
  it("a high-risk provider that builds in others' parts needs a written agreement with them", () => {
    const yes = { ...provider, thirdPartyParts: "yes" };
    expect(verdict(yes, "25-4").verdict).toBe("applies");
    expect(verdict(yes, "25-4").citations).toContain("AIA-Art25");
    expect(verdict({ ...provider, thirdPartyParts: "no" }, "25-4").verdict).toBe("does-not-apply");
    expect(verdict({ ...H7, scopeExclusion: "none" }, "25-4").verdict).toBe("does-not-apply");
  });

  it("an SME or small mid-cap provider is told of the simplified documentation and proportionate quality system", () => {
    for (const size of ["sme", "smc"]) {
      const a = { ...provider, thirdPartyParts: "no", companySize: size };
      expect(verdict(a, "Art11").reason, size).toContain("simplified");
      expect(verdict(a, "Art17").reason, size).toContain("Article 17(2)");
    }
    const large = { ...provider, thirdPartyParts: "no", companySize: "large" };
    expect(verdict(large, "Art11").reason).not.toContain("simplified");
  });

  it("the ceilings name the rule that fits the company's size", () => {
    const text = (size: string) => {
      const answers = { ...provider, thirdPartyParts: "no", companySize: size };
      const report = buildReport({
        answers,
        result: runFull(answers).result,
        ruleTitle: (id: string) => id,
        hints: [],
        disagreed: [],
        model: "",
        date: "2026-12-18",
        company: "Test Ltd",
        tool: "Tool",
        link: "",
      } as never);
      return report
        .find((s) => s.id === "penalties")!
        .blocks.flatMap((b) => (b.type === "item" ? [b.heading, ...b.lines] : [b.text]))
        .join(" ");
    };
    expect(text("sme")).toContain("As a small or medium-sized business");
    expect(text("smc")).toContain("As a small mid-cap company");
    expect(text("smc")).toContain("not for the banned practices");
    expect(text("large")).not.toContain("As a small");
  });
});

describe("Article 50 details and the laws beside the Act", () => {
  it("every transparency duty says when and how the notice is given (Article 50(5))", () => {
    const a = { ...provider, interaction: "public-direct", aiObvious: "no" };
    const found = verdict(a, "50-1");
    expect(found.verdict).toBe("applies");
    expect(found.reason).toContain("first interacts");
    expect(found.reason).toContain("accessibility");
  });

  it("marking duties point to the codes of practice (Article 50(7))", () => {
    const a = { ...provider, writesOwnText: "generates" };
    const found = verdict(a, "50-2");
    expect(found.verdict).toBe("applies");
    expect(found.citations).toContain("AIA-Art50-7");
  });

  it("the small print lists the laws that apply alongside, as items for a lawyer", () => {
    const report = buildReport({
      answers: provider,
      result: runFull(provider).result,
      ruleTitle: (id: string) => id,
      hints: [],
      disagreed: [],
      model: "",
      date: "2026-12-18",
      company: "Test Ltd",
      tool: "Tool",
      link: "",
    } as never);
    const small = report.find((s) => s.id === "smallprint")!;
    const text = small.blocks
      .map((b) => (b.type === "item" ? b.lines.join(" ") : b.text))
      .join(" ");
    expect(text).toContain("Article 2(7)");
    expect(text).toContain("Article 2(9)");
    expect(text).toContain("a lawyer has to check");
    expect(findBannedWording(text)).toEqual([]);
  });
});

describe("the new rules are complete", () => {
  it("every rule cites provisions that exist in the knowledge base", () => {
    const known = new Set(PROVISIONS_2026_11.map((p) => p.id));
    for (const rule of FULL_RULES) {
      for (const id of rule.provisionIds) expect(known.has(id), `${rule.id} ${id}`).toBe(true);
    }
  });
});
