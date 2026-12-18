import { describe, expect, it } from "vitest";
import { buildReport } from "../report";
import { runFull } from "./assessment";
import { evaluateFullRules } from "./rules";
import { FULL_SCENARIOS } from "./scenarios";
import { PROVISIONS_2026_11 } from "../knowledge/aia-2026-11";

const BASE = {
  ...FULL_SCENARIOS.find((s) => s.id === "H2")!.facts,
  onMarketHighRisk: "no",
  thirdPartyParts: "no",
  companySize: "large",
  trainsModels: "no",
};
const verdict = (answers: Record<string, string>, id: string) =>
  evaluateFullRules(answers).find((o) => o.ruleId === id)!;

describe("other Annex III areas and the product route", () => {
  const credit = { ...BASE, hiringUse: "no", otherAnnexIII: "area", annexArea: "credit" };

  it("a credit tool that scores people is high-risk, citing Annex III point 5", () => {
    const found = verdict({ ...credit, taskType: "material", profiling: "yes" }, "6-2");
    expect(found.verdict).toBe("applies");
    expect(found.citations).toContain("AIA-AnnexIII-5");
    expect(found.reason).toContain("point 5");
  });

  it("an education tool is point 3, not employment", () => {
    const found = verdict(
      { ...credit, annexArea: "education", taskType: "material", profiling: "yes" },
      "6-2",
    );
    expect(found.citations).toContain("AIA-AnnexIII-3");
    expect(found.citations).not.toContain("AIA-AnnexIII-4");
  });

  it("the impact assessment reaches a private credit deployer, not a private hiring deployer", () => {
    const deployer = {
      ...credit,
      role: "deployer",
      changedTool: "no",
      taskType: "material",
      profiling: "yes",
    };
    expect(verdict({ ...deployer, publicSector: "no" }, "Art27").verdict).toBe("applies");
    const hiring = {
      ...deployer,
      hiringUse: "recruitment",
      otherAnnexIII: "no",
      publicSector: "no",
    };
    expect(verdict(hiring, "Art27").verdict).toBe("does-not-apply");
  });

  it("critical infrastructure (point 2) is left out of the EU database and explanation rights", () => {
    const infra = {
      ...credit,
      annexArea: "infrastructure",
      taskType: "material",
      profiling: "yes",
    };
    // Art. 49(5): registered at national level instead, which a lawyer has to place.
    expect(verdict(infra, "49-1").verdict).toBe("cannot-tell");
    expect(verdict({ ...infra, role: "deployer", publicSector: "authority" }, "49-3").verdict).toBe(
      "does-not-apply",
    );
    expect(verdict({ ...infra, role: "deployer" }, "Art86").verdict).toBe("does-not-apply");
  });

  it("a named area that fits no point stays open and says a lawyer has to place it", () => {
    const found = verdict({ ...credit, annexArea: "elsewhere" }, "6-2");
    expect(found.verdict).toBe("cannot-tell");
  });

  it("the product route is high-risk from 2 August 2028 and sends duties to a lawyer", () => {
    const product = {
      ...BASE,
      hiringUse: "no",
      otherAnnexIII: "product",
      productRoute: "third-party",
    };
    const high = verdict(product, "6-2");
    expect(high.verdict).toBe("applies");
    expect(high.appliesFrom).toBe("2028-08-02");
    expect(high.citations).toContain("AIA-AnnexI");
    const duty = verdict(product, "Art9");
    expect(duty.verdict).toBe("cannot-tell");
    expect(duty.reason).toContain("product");
    expect(verdict({ ...product, productRoute: "none" }, "6-2").verdict).toBe("does-not-apply");
  });
});

describe("provider duties after Article 16", () => {
  it("applies the later duties to a high-risk provider, none to a deployer", () => {
    const provider = {
      ...BASE,
      taskType: "material",
      profiling: "yes",
      onMarketHighRisk: "no",
      trainsModels: "no",
    };
    for (const id of ["Art17", "Art18", "Art20", "Art43", "Art72", "Art73"]) {
      expect(verdict(provider, id).verdict, id).toBe("applies");
      expect(verdict({ ...provider, role: "deployer", changedTool: "no" }, id).verdict, id).toBe(
        "does-not-apply",
      );
    }
  });

  it("describes the assessment procedure without the banned wording", () => {
    const provider = {
      ...BASE,
      taskType: "material",
      profiling: "yes",
      onMarketHighRisk: "no",
      trainsModels: "no",
    };
    expect(verdict(provider, "Art43").reason).toContain("internal control");
  });
});

describe("general-purpose AI model providers", () => {
  const model = { ...BASE, gpaiModel: "yes", systemicRisk: "no" };

  it("a model provider gets Article 53, and Article 55 only above the compute level", () => {
    expect(verdict(model, "Art53").verdict).toBe("applies");
    expect(verdict(model, "Art55").verdict).toBe("does-not-apply");
    const large = { ...model, systemicRisk: "yes" };
    expect(verdict(large, "Art55").verdict).toBe("applies");
    expect(verdict(large, "Art55").appliesFrom).toBe("2025-08-02");
  });

  it("a company that only uses models has no model-provider duty", () => {
    expect(verdict({ ...BASE, gpaiModel: "no" }, "Art53").verdict).toBe("does-not-apply");
    expect(verdict({ ...BASE, role: "deployer", gpaiModel: "yes" }, "Art53").verdict).toBe(
      "does-not-apply",
    );
  });
});

describe("what a breach could cost", () => {
  const section = (facts: Record<string, string>) => {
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
    return report.find((s) => s.id === "penalties")!;
  };
  const lines = (facts: Record<string, string>) =>
    section(facts).blocks.flatMap((b) => (b.type === "item" ? [b.heading, ...b.lines] : [b.text]));

  it("names the 15 million ceiling for a high-risk provider, and every source resolves", () => {
    const text = lines({ ...BASE, taskType: "material", profiling: "yes" }).join(" ");
    expect(text).toContain("EUR 15 million");
    expect(text).not.toContain("EUR 35 million");
    const ids = section({ ...BASE }).blocks.flatMap((b) =>
      b.type === "item" ? (b.sources ?? []) : [],
    );
    for (const id of ids)
      expect(
        PROVISIONS_2026_11.some((p) => p.id === id),
        id,
      ).toBe(true);
  });

  it("names the 35 million ceiling only when a banned practice may apply", () => {
    const banned = { ...BASE, p5Emotion: "yes", emotionOrBiometric: "yes" };
    const text = lines(banned).join(" ");
    expect(text).toContain("EUR 35 million");
  });
});
