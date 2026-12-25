import { describe, expect, it } from "vitest";
import { FULL_FACTS } from "./full/facts";
import { runFull } from "./full/assessment";
import { FULL_SCENARIOS } from "./full/scenarios";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { findBannedWording } from "./legal-test";
import { REPORT_SECTIONS, blockText, buildReport, type Block, type ReportInput } from "./report";
import { RULE_TEMPLATES } from "./templates";
import { checklistItems } from "./vendor-checklist";

const KNOWN = new Set(PROVISIONS_2026_11.map((p) => p.id));
/** Hours, money, percentages and scores never appear in the new sections. */
const NO_NUMBERS = /%|\bpercent|[€$£]|\bEUR\b|\bUSD\b|\bhours?\b|\d\s?hrs?\b|\bscore/i;
const OVERCLAIM =
  /\bcompl(y|ies|iance)\b|conformity|certif|guarantee|\bready\b|(meets?|satisf\w+|fulfils?) (the|all|your|article)/i;
const NEW = ["guidance", "templates", "checklist"] as const;

/** Answers any question the engine asks that the script left out, with "no" or the first option. */
function complete(facts: Record<string, string>): Record<string, string> {
  const out = { ...facts };
  for (let i = 0; i < 30; i += 1) {
    try {
      runFull(out);
      return out;
    } catch (error) {
      const found = /asked "([^"]+)"/.exec(String((error as Error).message));
      const fact = found && FULL_FACTS.find((f) => f.id === found[1]);
      if (!fact) throw error;
      out[fact.id] = fact.options.find((o) => o.value === "no")?.value ?? fact.options[0]!.value;
    }
  }
  throw new Error("answers did not settle");
}

const reportFor = (
  id: string,
  extra: Partial<ReportInput> = {},
  facts?: Record<string, string>,
) => {
  const scenario = FULL_SCENARIOS.find((s) => s.id === id)!;
  const answers = facts ?? scenario.facts;
  return buildReport({
    company: "Northstar",
    tool: "Screener",
    link: "",
    answers,
    hints: [],
    disagreed: [],
    model: "",
    result: runFull(answers).result,
    date: "2026-12-14",
    ruleTitle: (rule) => `Rule ${rule}`,
    ...extra,
  });
};
type Report = ReturnType<typeof reportFor>;
const blocksOf = (report: Report, id: string) => report.find((s) => s.id === id)!.blocks;
const guidesOf = (report: Report) =>
  blocksOf(report, "guidance").flatMap((b) => (b.type === "guide" ? [b] : []));
const stepsOf = (report: Report) =>
  blocksOf(report, "next").flatMap((b) =>
    b.type === "item" && /^\d+\./.test(b.heading) ? [b] : [],
  );
const newText = (report: Report) =>
  NEW.map((s) => blocksOf(report, s).map(blockText).join("\n")).join("\n");

describe("the report carries guidance, templates and the vendor checklist", () => {
  it("puts three new sections after the next steps, in order", () => {
    const ids = REPORT_SECTIONS.map((s) => s.id);
    expect(ids.slice(ids.indexOf("next"), ids.indexOf("next") + 4)).toEqual([
      "next",
      "guidance",
      "templates",
      "checklist",
    ]);
  });

  it("gives EVERY numbered next step its own guide, in the same order, for every scenario", () => {
    for (const { id } of FULL_SCENARIOS) {
      const report = reportFor(id);
      const steps = stepsOf(report);
      const guides = guidesOf(report);
      // No filter: a step with no guide key is itself the failure.
      for (const step of steps) expect(step.guideKey, `${id}: ${step.heading}`).toBeDefined();
      expect(
        steps.map((s) => s.guideKey),
        id,
      ).toEqual(guides.map((g) => g.key));
      for (const g of guides) {
        expect(g.steps.length, `${id}/${g.key}`).toBeGreaterThanOrEqual(2);
        expect(g.sizeLabel).toMatch(/^(Small|Medium|Large) \(indicative estimate\)$/);
        for (const l of [...g.steps, ...g.prepare, ...g.askVendor])
          expect(KNOWN.has(l.source), `${id}/${g.key}: ${l.source}`).toBe(true);
      }
    }
  });

  it("shows the guide of the Art 26 duty, which a deployer always has", () => {
    const keys = guidesOf(reportFor("H1")).map((g) => g.key);
    expect(keys).toContain("Art26");
    expect(keys).toContain("Art86");
  });

  it("offers each template a duty maps to, once, and none for a rule with an exclusion", () => {
    for (const { id } of FULL_SCENARIOS) {
      const report = reportFor(id);
      const guides = guidesOf(report);
      const wanted = new Set(
        guides.flatMap((g) => {
          const plan =
            g.key in RULE_TEMPLATES
              ? RULE_TEMPLATES[g.key as keyof typeof RULE_TEMPLATES]
              : undefined;
          return plan && "use" in plan ? plan.use : [];
        }),
      );
      const given = blocksOf(report, "templates").flatMap((b) =>
        b.type === "template" ? [b.id] : [],
      );
      expect([...given].sort(), id).toEqual([...wanted].sort());
      for (const g of guides) {
        const plan =
          g.key in RULE_TEMPLATES
            ? RULE_TEMPLATES[g.key as keyof typeof RULE_TEMPLATES]
            : undefined;
        const expected = plan && "use" in plan ? [...plan.use].sort() : [];
        expect(g.templates.map((t) => t.id).sort(), `${id}/${g.key}`).toEqual(expected);
      }
    }
  });

  it("fills the company and the tool into the templates", () => {
    const all = FULL_SCENARIOS.flatMap(({ id }) =>
      blocksOf(reportFor(id), "templates").flatMap((b) => (b.type === "template" ? [b.text] : [])),
    );
    expect(all.length).toBeGreaterThan(5);
    for (const text of all) {
      expect(text).not.toContain("[Company]");
      expect(text).not.toContain("[Tool]");
    }
    expect(all.join("\n")).toContain("Northstar");
  });
});

describe("the vendor checklist in the report", () => {
  /** Rule ids the engine itself says have a vendor to ask, or are a deployer's own applying duty. */
  const expected = (id: string) => {
    const { result } = runFull(FULL_SCENARIOS.find((s) => s.id === id)!.facts);
    return result.obligations
      .filter(
        (o) =>
          checklistItems(o.ruleId).length > 0 &&
          (o.vendorQuestion || (result.role === "deployer" && o.verdict === "applies")),
      )
      .map((o) => o.ruleId);
  };

  it("lists exactly the rules a vendor answers for, for every scenario (derived from the engine, not the report)", () => {
    let total = 0;
    for (const { id } of FULL_SCENARIOS) {
      const lists = blocksOf(reportFor(id), "checklist").flatMap((b) =>
        b.type === "checklist" ? [b.ruleId] : [],
      );
      expect(lists, id).toEqual(expected(id));
      total += lists.length;
    }
    expect(total).toBeGreaterThan(60);
  });

  it("a deployer who uses a tool for a banned practice and Art 26 still gets the lead warning, not just a form (H8)", () => {
    const report = reportFor("H8");
    for (const s of NEW) {
      const first = blocksOf(report, s)[0]!;
      expect(blockText(first), s).toMatch(/Do not use this tool until a lawyer has checked it/);
    }
  });

  it("a firm that is both because it put its brand on a vendor's tool still sees the vendor questions", () => {
    const h1 = FULL_SCENARIOS.find((s) => s.id === "H1")!.facts;
    const lists = blocksOf(
      reportFor("H1", {}, complete({ ...h1, changedTool: "name" })),
      "checklist",
    ).filter((b) => b.type === "checklist");
    expect(lists.length).toBeGreaterThan(0);
  });

  it("says in each list whether the duty is the provider's or the customer's, by the verdict", () => {
    const all = FULL_SCENARIOS.flatMap(({ id }) => blocksOf(reportFor(id), "checklist"));
    const lists = all.flatMap((b) => (b.type === "checklist" ? [b] : []));
    expect(
      lists.some((b) => b.intro.startsWith("This duty sits with the provider or another party")),
    ).toBe(true);
    expect(lists.some((b) => b.intro.startsWith("This duty is yours"))).toBe(true);
  });

  it("defines Full, Partial and None as what the customer has seen, and says nothing is checked or scored", () => {
    const text = blocksOf(reportFor("H1"), "checklist").map(blockText).join(" ");
    expect(text).toContain("Full (I have seen documents that cover this)");
    expect(text).toContain("Partial (I have seen some)");
    expect(text).toContain("None (I have seen nothing)");
    expect(text).toMatch(/your own answers\. We have not checked them\. They change no verdict/);
    expect(text).not.toMatch(/\d+\s?%|\bscore|\btotal\b|out of \d+|\bof \d+ answered/i);
  });

  it("carries the customer's own answers into the item they belong to, and drops unknown ones", () => {
    const lists = blocksOf(reportFor("H1"), "checklist").flatMap((b) =>
      b.type === "checklist" ? [b] : [],
    );
    const art9 = lists.find((b) => b.ruleId === "Art9")!;
    const [a, b2] = [art9.items[0]!.id, art9.items[1]!.id];
    const given = reportFor("H1", { checklist: { [a]: "partial", [b2]: "none", "zzz:1": "full" } });
    const again = blocksOf(given, "checklist").flatMap((b) => (b.type === "checklist" ? [b] : []));
    const items = again.flatMap((b) => b.items);
    expect(items.filter((i) => i.answer).map((i) => [i.id, i.answer])).toEqual([
      [a, "partial"],
      [b2, "none"],
    ]);
    expect(again.find((b) => b.ruleId === "Art9")!.items[0]!.answer).toBe("partial");
  });
});

describe("wording of everything new", () => {
  const sets = () => {
    const base = FULL_SCENARIOS.map((s) => ({
      id: s.id,
      facts: s.facts as Record<string, string>,
    }));
    const variations = FULL_SCENARIOS.flatMap((s) =>
      FULL_FACTS.flatMap((fact) =>
        fact.options
          .filter((o) => o.value !== (s.facts as Record<string, string>)[fact.id])
          .map((o) => ({
            id: s.id,
            facts: { ...(s.facts as Record<string, string>), [fact.id]: o.value },
          })),
      ),
    );
    // Every 25th variation (each report build tries every answer, so all of them take minutes); the guidance texts themselves are checked for every rule and role in guidance.test.ts, so the run stays short and is the same every time.
    return [...base, ...variations.filter((_, i) => i % 25 === 0)];
  };

  it("has no banned wording, overclaim, hours, money or score, in any scenario or single-answer variation", () => {
    let built = 0;
    for (const { id, facts } of sets()) {
      let report: Report;
      try {
        report = reportFor(id, {}, facts);
      } catch {
        continue; // an answer set the engine cannot finish is not a report
      }
      built += 1;
      const text = newText(report);
      expect(findBannedWording(text), id).toEqual([]);
      expect(text.match(OVERCLAIM), `${id}: overclaim`).toBeNull();
      expect(text.match(NO_NUMBERS), `${id}: number`).toBeNull();
    }
    expect(built).toBeGreaterThan(40);
  }, 90_000);

  it("the number check fires on what it exists for (positive control)", () => {
    for (const bad of ["80% complete", "EUR 500", "two hours", "3 percent", "score 4", "$40"])
      expect(bad, bad).toMatch(NO_NUMBERS);
  });

  it("uses the Art 47 and 48 phrasing in the guidance a provider reads", () => {
    const text = blocksOf(reportFor("H5"), "guidance").map(blockText).join(" ");
    expect(text).toContain("the written declaration the Act requires");
    expect(text).toContain("the marking the Act requires");
    expect(text).not.toMatch(/declaration of conformity|conformity|\bCE\b/);
  });

  it("every block of every new section is one of the known kinds, and no section is empty", () => {
    const kinds: Block["type"][] = ["text", "guide", "template", "checklist"];
    for (const { id } of FULL_SCENARIOS) {
      const report = reportFor(id);
      for (const s of NEW) {
        const blocks = blocksOf(report, s);
        expect(blocks.length, `${id}/${s}`).toBeGreaterThan(0);
        for (const b of blocks) expect(kinds, `${id}/${s}`).toContain(b.type);
      }
    }
  });
});
