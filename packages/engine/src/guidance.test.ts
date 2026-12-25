import { describe, expect, it } from "vitest";
import { FULL_RULES, type FullRuleId } from "./full/rules";
import {
  GUIDANCE,
  SPECIAL_GUIDANCE,
  guidanceForKey,
  SIZE_LABEL,
  guidanceFor,
  guidanceGaps,
  sizeOfEffort,
  type Guidance,
  type GuidanceLine,
} from "./guidance";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { findBannedWording } from "./legal-test";
import { tasksFor } from "./tasks";

const IDS = FULL_RULES.map((r) => r.id);
const KNOWN = new Set(PROVISIONS_2026_11.map((p) => p.id));
const ROLES = ["provider", "deployer", "both", "unknown"] as const;
const linesOf = (g: Pick<Guidance, "steps" | "prepare" | "askVendor">): GuidanceLine[] => [
  ...g.steps,
  ...g.prepare,
  ...g.askVendor,
];
const allGuidance = () =>
  IDS.flatMap((id) => ROLES.map((role) => ({ id, role, g: guidanceFor(id, role) })));
const textOf = (g: Guidance) =>
  [...linesOf(g).map(([t]) => t), g.owner, g.sizeLabel, g.effort].join("\n");

describe("guidance covers exactly the rules the engine has", () => {
  it("has an entry for every rule and none for a name that is not a rule", () => {
    expect(Object.keys(GUIDANCE).sort()).toEqual([...IDS].sort());
    expect(guidanceGaps(IDS, GUIDANCE)).toEqual({ missing: [], stale: [] });
  });

  it("fails closed when a rule is added or renamed in the producer", () => {
    const renamed = IDS.map((id) => (id === "Art14" ? ("Art14-renamed" as FullRuleId) : id));
    expect(guidanceGaps(renamed, GUIDANCE)).toEqual({
      missing: ["Art14-renamed"],
      stale: ["Art14"],
    });
    expect(guidanceGaps([...IDS, "Art99x" as FullRuleId], GUIDANCE).missing).toEqual(["Art99x"]);
  });
});

describe("every guidance line cites a provision that resolves", () => {
  it("has steps, something to prepare and something to ask, each with a known provision", () => {
    for (const id of IDS) {
      const entry = GUIDANCE[id];
      expect(entry.steps.length, `${id} steps`).toBeGreaterThanOrEqual(2);
      expect(entry.prepare.length, `${id} prepare`).toBeGreaterThanOrEqual(1);
      // Nothing to ask a vendor is allowed only with a stated reason.
      if (entry.askVendor.length === 0)
        expect(entry.noVendorAsk?.trim().length ?? 0, `${id} noVendorAsk`).toBeGreaterThan(30);
      for (const [text, source] of linesOf(entry)) {
        expect(text.trim().length, `${id}: empty line`).toBeGreaterThan(15);
        expect(KNOWN.has(source), `${id}: ${source} does not resolve`).toBe(true);
      }
    }
  });

  it("starts no step with a number, because the report numbers them", () => {
    for (const id of IDS)
      for (const [text] of GUIDANCE[id].steps) expect(text, id).not.toMatch(/^\d+[.)]/);
  });
});

describe("indicative size", () => {
  it("follows the effort word of the next step, for every rule and role", () => {
    for (const { id, role, g } of allGuidance()) {
      const effort = tasksFor(id, role)[2];
      expect(g.effort, `${id}/${role}`).toBe(effort);
      expect(g.size, `${id}/${role}`).toBe(sizeOfEffort(effort));
    }
  });

  it("maps the effort vocabulary, and refuses a word it does not know", () => {
    expect(["under an hour", "a day", "a few days"].map(sizeOfEffort)).toEqual([
      "small",
      "small",
      "small",
    ]);
    expect(["days", "weeks"].map(sizeOfEffort)).toEqual(["medium", "medium"]);
    expect(sizeOfEffort("months")).toBe("large");
    expect(() => sizeOfEffort("a fortnight")).toThrow(/effort/);
  });

  it("covers all three sizes and always says it is an indicative estimate", () => {
    const sizes = new Set(allGuidance().map(({ g }) => g.size));
    expect([...sizes].sort()).toEqual(["large", "medium", "small"]);
    expect(SIZE_LABEL).toEqual({
      small: "Small (indicative estimate)",
      medium: "Medium (indicative estimate)",
      large: "Large (indicative estimate)",
    });
    for (const { g } of allGuidance()) expect(g.sizeLabel).toBe(SIZE_LABEL[g.size]);
  });

  it("contains no hours, money, percentage or score", () => {
    for (const { id, role, g } of allGuidance()) {
      const text = textOf(g);
      expect(text, `${id}/${role}`).not.toMatch(
        /\b\d+\s?(hours?|hrs?|h)\b|[€$£]|\bEUR\b|\bUSD\b|%|percent|\bscore/i,
      );
    }
  });
});

describe("wording", () => {
  it("uses no banned wording in any guidance, for any rule or role", () => {
    for (const { id, role, g } of allGuidance())
      expect(findBannedWording(textOf(g)), `${id}/${role}`).toEqual([]);
  });

  it("names the declaration and the marking as the Act requires them", () => {
    const text = textOf(guidanceFor("Art43", "provider"));
    expect(text).toContain("the written declaration the Act requires");
    expect(text).toContain("the marking the Act requires");
    expect(text).not.toMatch(/declaration of conformity|conformity|\bCE\b/i);
  });

  it("uses only the three verdict words", () => {
    for (const { g } of allGuidance())
      expect(textOf(g)).not.toMatch(/\b(not applicable|passed|failed|non-?compliance)\b/i);
  });
});

describe("variants and determinism", () => {
  it("a deployer is told to ask the provider for the Art 6(3) assessment, a provider to write it", () => {
    const deployer = guidanceFor("6-3", "deployer")
      .steps.map(([t]) => t)
      .join(" ");
    const provider = guidanceFor("6-3", "provider")
      .steps.map(([t]) => t)
      .join(" ");
    expect(deployer).toMatch(/ask the provider/i);
    expect(provider).toMatch(/write/i);
    expect(deployer).not.toBe(provider);
  });

  it("gives the same output for the same input (the arch rule fixed-guidance-text keeps models out)", () => {
    for (const { id, role } of allGuidance())
      expect(guidanceFor(id, role), `${id}/${role}`).toEqual(guidanceFor(id, role));
  });
});

describe("the two steps that belong to no single rule", () => {
  const KEYS = Object.keys(SPECIAL_GUIDANCE) as (keyof typeof SPECIAL_GUIDANCE)[];
  it.each(KEYS)(
    "%s: every line cites a provision that resolves, with clean wording and a size",
    (key) => {
      expect(KEYS.length).toBeGreaterThan(0);
      for (const role of ROLES) {
        const g = guidanceForKey(key, role);
        const lines = linesOf(g);
        expect(lines.length).toBeGreaterThan(0);
        for (const [text, id] of lines) {
          expect(KNOWN.has(id), `${key}: ${id}`).toBe(true);
          expect(findBannedWording(text)).toEqual([]);
        }
        expect(g.sizeLabel).toMatch(/indicative estimate/);
        expect(g.askVendor.length > 0 || g.noVendorAsk).toBeTruthy();
      }
    },
  );
});

describe("two lines the legal re-review pinned", () => {
  it("Art60: silence counts as approval only where national law says so", () => {
    const text = guidanceFor("Art60", "provider")
      .steps.map(([t]) => t)
      .join(" ");
    expect(text).toMatch(/only where national law provides for tacit approval/);
  });
  it("Art26: the duty to tell the provider first is cited to Article 26", () => {
    const line = guidanceFor("Art26", "deployer").steps.find(([t]) =>
      /immediately tell the provider first/.test(t),
    );
    expect(line?.[1]).toBe("AIA-Art26");
  });
});
