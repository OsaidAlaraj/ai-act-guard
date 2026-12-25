// Findings of the t-042 legal and correctness review (T-043 step 1), each fixed behind a test that
// failed first. Answers are invented; provisions are cited from the knowledge base only.
import { describe, expect, it } from "vitest";
import { findBannedWording } from "../legal-test";
import { blockText, buildReport } from "../report";
import { runFull } from "./assessment";
import { FULL_FACTS } from "./facts";
import { DATE_TO_CONFIRM, evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";

const BASE = {
  ...FULL_SCENARIOS.find((s) => s.id === "H2")!.facts,
  onMarketHighRisk: "no",
  thirdPartyParts: "no",
  companySize: "large",
  trainsModels: "no",
};
const verdict = (answers: Record<string, string>, id: string) =>
  evaluateFullRules(answers).find((o) => o.ruleId === id)!;
const hiring = { ...BASE, hiringUse: "recruitment", taskType: "material", profiling: "yes" };

describe("a second area never erases the first (review: classify)", () => {
  it("a profiling hiring tool stays high-risk when a product or another area is also named", () => {
    for (const extra of [
      { otherAnnexIII: "product", productRoute: "none" },
      { otherAnnexIII: "area", annexArea: "elsewhere" },
    ]) {
      const found = verdict({ ...hiring, ...extra }, "6-2");
      expect(found.verdict, JSON.stringify(extra)).toBe("applies");
      expect(found.reason).toContain("point 4");
    }
  });

  it("a hiring tool that is also a biometric tool follows the point 1 procedure (Art. 43(1))", () => {
    const both = { ...hiring, otherAnnexIII: "area", annexArea: "remote-biometric" };
    const found = verdict(both, "Art43");
    expect(found.reason).toContain("outside body");
    expect(found.citations).toContain("AIA-AnnexIII-1");
    expect(found.citations).toContain("AIA-AnnexIII-4");
  });

  it("hiring plus critical infrastructure is still registered in the EU database (point 4)", () => {
    const both = { ...hiring, otherAnnexIII: "area", annexArea: "infrastructure" };
    expect(verdict(both, "49-1").verdict).toBe("applies");
  });
});

describe("registration of point 2 systems (Art. 49(5))", () => {
  it("critical infrastructure is registered at national level, which a lawyer has to place", () => {
    const infra = {
      ...BASE,
      hiringUse: "no",
      otherAnnexIII: "area",
      annexArea: "infrastructure",
      taskType: "material",
      profiling: "yes",
    };
    const found = verdict(infra, "49-1");
    expect(found.verdict).toBe("cannot-tell");
    expect(found.reason).toContain("national level");
    expect(found.citations).toContain("AIA-Art49");
  });
});

describe("the product route carries its own date and wording", () => {
  const product = {
    ...BASE,
    hiringUse: "no",
    otherAnnexIII: "product",
    productRoute: "third-party",
    role: "deployer",
    changedTool: "name",
  };

  it("a deployer who becomes the provider is dated 2 August 2028 on the product route", () => {
    expect(verdict(product, "25-1").appliesFrom).toBe("2028-08-02");
  });

  it("no Article 6(3) exception is open to a product, and the reason says why", () => {
    const found = verdict({ ...product, taskType: "narrow" }, "6-3");
    expect(found.verdict).toBe("does-not-apply");
    expect(found.reason).toContain("Annex III");
    expect(found.reason).not.toContain("materially influences");
  });

  it("the vendor question names the tool's own use and date, not hiring", () => {
    const credit = {
      ...BASE,
      role: "deployer",
      changedTool: "no",
      hiringUse: "no",
      otherAnnexIII: "area",
      annexArea: "credit",
      taskType: "material",
      profiling: "yes",
    };
    const asked = (a: Record<string, string>) =>
      evaluateFullRules(a).find((o) => o.vendorQuestion)?.vendorQuestion ?? "";
    expect(asked(credit)).toContain("creditworthiness");
    expect(asked(credit)).not.toContain("work");
    expect(asked(credit)).toContain("2 December 2027");
    expect(asked({ ...product, changedTool: "no" })).toContain("2 August 2028");
    expect(asked({ ...hiring, role: "deployer", changedTool: "no" })).toContain("work");
  });
});

describe("wording the law supports (review: legal)", () => {
  const provider = { ...hiring, role: "provider", changedTool: "no" };

  it("Art. 73 counts awareness of the provider or the deployer", () => {
    expect(verdict(provider, "Art73").reason).toContain("or, where applicable, the deployer");
  });

  it("Art. 43 names common specifications and the authority acting as notified body", () => {
    const bio = {
      ...provider,
      hiringUse: "no",
      otherAnnexIII: "area",
      annexArea: "remote-biometric",
    };
    const reason = verdict(bio, "Art43").reason;
    expect(reason).toContain("common specifications");
    expect(reason).toContain("law enforcement, immigration or asylum");
  });

  it("registration for points 1, 6 and 7 goes in the secure, non-public section (Art. 49(4))", () => {
    const police = {
      ...provider,
      hiringUse: "no",
      otherAnnexIII: "area",
      annexArea: "law-enforcement",
    };
    expect(verdict(police, "49-1").reason).toContain("non-public");
  });

  it("the open-source exception keeps its condition and the representative exemption", () => {
    const model = { ...BASE, gpaiModel: "yes", systemicRisk: "no" };
    expect(verdict(model, "Art53").reason).toContain("made publicly available");
    const abroad = verdict({ ...model, providerBase: "outside" }, "Art54");
    expect(abroad.verdict).toBe("applies");
    expect(abroad.reason).toContain("authorised representative");
    expect(abroad.reason).toContain("unless they carry systemic risk");
  });

  it("the systemic-risk compute level is a presumption, not the only route", () => {
    const model = { ...BASE, gpaiModel: "yes", systemicRisk: "no" };
    expect(verdict(model, "Art55").reason).toContain("presumed");
  });

  it("the product question follows Article 6(1a) to (1c)", () => {
    const help = FULL_FACTS.find((f) => f.id === "productRoute")!.help ?? "";
    expect(help).not.toContain("radio equipment");
    expect(help).toContain("health or safety");
  });

  it("the area options stay inside what Annex III lists", () => {
    const area = FULL_FACTS.find((f) => f.id === "annexArea")!;
    const label = (v: string) => area.options.find((o) => o.value === v)!.label;
    expect(label("emotion")).toContain("biometric");
    expect(label("law-enforcement")).toContain("police");
    expect(label("justice")).toContain("researching");
    expect(label("elections")).toContain("directly");
  });
});

describe("what a breach could cost, read against Article 99", () => {
  const lines = (facts: Record<string, string>) => {
    const { result } = runFull(facts);
    const report = buildReport({
      answers: facts,
      result,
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
      .blocks.flatMap((b) => (b.type === "item" ? [b.heading, ...b.lines] : [blockText(b)]))
      .join(" ");
  };

  it("keeps the lower-of rule to Article 99 and adds the small mid-cap rule for the lower tiers", () => {
    const text = lines({ ...BASE, taskType: "material", profiling: "yes" });
    expect(text).toContain("Article 99(6)");
    expect(text).toContain("Article 99(6a)");
    expect(text).not.toContain(
      "each ceiling is the lower of the two amounts (Article 99(1) and (6))",
    );
  });

  it("does not put Articles 72 and 73 under a ceiling Article 99 does not give them", () => {
    const text = lines({ ...BASE, taskType: "material", profiling: "yes" });
    expect(text).toContain("Articles 72 and 73");
    expect(text).toContain("Article 99(1)");
  });

  it("shows the provider ceiling for a product-route tool whose duties go to a lawyer", () => {
    const text = lines({
      ...BASE,
      hiringUse: "no",
      otherAnnexIII: "product",
      productRoute: "third-party",
      productSection: "a",
    });
    expect(text).toContain("EUR 15 million");
  });

  it("no new text uses banned wording", () => {
    const text = lines({ ...BASE, taskType: "material", profiling: "yes" });
    expect(findBannedWording(text)).toEqual([]);
  });
});

describe("a general-purpose model provider is not left to the automatic path", () => {
  const model = {
    usesAi: "yes",
    euLink: "yes",
    scopeExclusion: "none",
    p5Manipulation: "no",
    p5Scoring: "no",
    p5Biometric: "no",
    p5Emotion: "no",
    p5Sexual: "no",
    role: "provider",
    hiringUse: "no",
    otherAnnexIII: "no",
    interaction: "public-direct",
    writesOwnText: "generates",
    onMarketBeforeAug2026: "no",
    emotionOrBiometric: "no",
    providerBase: "eu",
    sectorOrCountries: "no",
  };
  const review = (extra: Record<string, string>) => runFull({ ...model, ...extra }).result.review;

  it("a model with systemic risk goes to a lawyer, one without to a compliance expert", () => {
    expect(review({ gpaiModel: "yes", systemicRisk: "yes" }).level).toBe("lawyer");
    expect(review({ gpaiModel: "yes", systemicRisk: "no" }).level).toBe("compliance-expert");
  });

  it("a company that provides no model stays automatic", () => {
    expect(review({ gpaiModel: "no" }).level).toBe("automatic");
  });
});

describe("the date a lawyer has to confirm (Articles 43, 47, 48, 49, 72, 73, 86)", () => {
  const providerFacts = { ...BASE, taskType: "material", profiling: "yes" };
  const deployerFacts = { ...providerFacts, role: "deployer", changedTool: "no" };
  const everyAnswer = [providerFacts, deployerFacts];

  it("each such duty says so, in the reason and in the variant", () => {
    for (const id of Object.keys(DATE_TO_CONFIRM)) {
      const found = everyAnswer.map((a) => verdict(a, id)).find((o) => o.verdict === "applies");
      expect(found, id).toBeDefined();
      expect(found!.reason, id).toContain("A lawyer has to confirm this date");
      expect(found!.reason, id).toContain("Article 113");
      expect(found!.variant, id).toContain("date-open");
    }
  });

  it("every duty that is dated 'on its face' is on the list, so none is forgotten", () => {
    for (const a of everyAnswer) {
      for (const o of evaluateFullRules(a)) {
        if (o.reason.includes("on its face")) {
          expect(Object.keys(DATE_TO_CONFIRM), o.ruleId).toContain(o.ruleId);
        }
      }
    }
  });

  it("duties in Sections 1 to 3 are not marked, because Article 113(c) names them", () => {
    for (const id of ["Art9", "Art17", "Art26", "Art27"]) {
      for (const a of everyAnswer) expect(verdict(a, id).reason).not.toContain("confirm this date");
    }
  });

  it("the report lists the dates to confirm, with Article 113 as source", () => {
    const { result } = runFull(providerFacts);
    const report = buildReport({
      answers: providerFacts,
      result,
      ruleTitle: (id: string) => id,
      hints: [],
      disagreed: [],
      model: "",
      date: "2026-12-18",
      company: "Test Ltd",
      tool: "Tool",
      link: "",
    } as never);
    const missing = report.find((s) => s.id === "missing")!.blocks;
    const item = missing.find((b) => b.type === "item" && b.heading.includes("date"));
    expect(item).toBeDefined();
    expect(item && item.type === "item" ? item.sources : []).toContain("AIA-Art113");
  });
});

describe("the penalties introduction reads in short paragraphs", () => {
  it("keeps each paragraph under 300 characters and keeps both facts", () => {
    for (const size of [undefined, "sme", "smc"]) {
      const answers = {
        ...BASE,
        taskType: "material",
        profiling: "yes",
        ...(size ? { companySize: size } : {}),
      };
      const { result } = runFull(answers);
      const report = buildReport({
        answers,
        result,
        ruleTitle: (id: string) => id,
        hints: [],
        disagreed: [],
        model: "",
        date: "2026-12-18",
        company: "Test Ltd",
        tool: "Tool",
        link: "",
      } as never);
      const intro = report
        .find((s) => s.id === "penalties")!
        .blocks.filter((b) => b.type === "text");
      expect(intro.length, String(size)).toBeGreaterThanOrEqual(2);
      for (const b of intro) if (b.type === "text") expect(b.text.length, b.text).toBeLessThan(300);
      const all = intro.map((b) => (b.type === "text" ? b.text : "")).join(" ");
      expect(all).toContain("effective, proportionate and dissuasive");
      expect(all).toContain("Article 101");
    }
  });
});
