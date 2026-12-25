import { EXPECTED_ROLES } from "./test-case";
import { describe, expect, it } from "vitest";
import { FULL_RULES, type FullRuleId } from "./full/rules";
import { PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import { findBannedWording } from "./legal-test";
import {
  RULE_TEMPLATES,
  templatesFor,
  TEMPLATES,
  fillTemplate,
  templateGaps,
  type TemplateId,
} from "./templates";

const IDS = FULL_RULES.map((r) => r.id);
const KNOWN = new Set(PROVISIONS_2026_11.map((p) => p.id));

describe("the template set is derived from the rules", () => {
  it("maps every rule to templates or to a reasoned exclusion, and nothing else", () => {
    expect(Object.keys(RULE_TEMPLATES).sort()).toEqual([...IDS].sort());
    expect(templateGaps(IDS, RULE_TEMPLATES, TEMPLATES)).toEqual({
      missing: [],
      stale: [],
      unknownTemplates: [],
      unused: [],
      unreasoned: [],
    });
  });

  it("fails closed on a renamed rule, an unknown template, an orphan template and a bare exclusion", () => {
    const renamed = IDS.map((id) => (id === "50-1" ? ("50-1-renamed" as FullRuleId) : id));
    const gaps = templateGaps(renamed, RULE_TEMPLATES, TEMPLATES);
    expect(gaps.missing).toEqual(["50-1-renamed"]);
    expect(gaps.stale).toEqual(["50-1"]);

    const unknown = { ...RULE_TEMPLATES, Art4: { use: ["nope" as TemplateId] } };
    expect(templateGaps(IDS, unknown, TEMPLATES).unknownTemplates).toEqual(["nope"]);

    const bare = { ...RULE_TEMPLATES, "2-scope": { none: "" } };
    expect(templateGaps(IDS, bare, TEMPLATES).unreasoned).toEqual(["2-scope"]);

    const fewer = { ...RULE_TEMPLATES, Art4: { none: "removed for this check, long enough" } };
    expect(templateGaps(IDS, fewer, TEMPLATES).unused).toContain("literacy-plan");
  });

  it("gives the named examples a template: notice, literacy plan, oversight, incident log, vendor email", () => {
    const used = (id: FullRuleId) => {
      const plan = RULE_TEMPLATES[id];
      return "use" in plan ? plan.use : [];
    };
    expect(used("50-1")).toContain("ai-notice");
    expect(used("Art4")).toContain("literacy-plan");
    expect(used("Art14")).toContain("oversight-procedure");
    expect(used("Art26")).toContain("oversight-procedure");
    expect(used("Art73")).toContain("incident-log");
    expect(used("25-4")).toContain("vendor-request");
  });

  it("states why a rule has no template, in words", () => {
    for (const id of IDS) {
      const plan = RULE_TEMPLATES[id];
      if ("none" in plan) expect(plan.none.trim().length, id).toBeGreaterThan(20);
    }
  });
});

describe("every template", () => {
  it.each(Object.entries(TEMPLATES))(
    "%s is a fillable, marked draft with a resolving source",
    (id, t) => {
      expect(t.id).toBe(id);
      expect(t.title.length).toBeGreaterThan(5);
      expect(t.provisionIds.length).toBeGreaterThan(0);
      for (const p of t.provisionIds) expect(KNOWN.has(p), `${id}: ${p}`).toBe(true);
      expect(t.body).toMatch(/\[[A-Za-z][^\]]+\]/);
      expect(t.body).toContain("Draft, not legal advice");
      expect(findBannedWording(t.body)).toEqual([]);
      expect(t.body).not.toMatch(/\b\d+\s?(hours?|hrs?)\b|[€$£]|%|\bscore/i);
      expect(t.body).not.toMatch(/conformity|\bCE\b/);
    },
  );

  it("fills the company and the tool when known, and keeps other placeholders to fill", () => {
    const body = fillTemplate("ai-notice", { company: "Invented Ltd", tool: "Help Bot" });
    expect(body).toContain("Invented Ltd");
    expect(body).toContain("Help Bot");
    expect(body).not.toContain("[Company]");
    expect(body).not.toContain("[Tool]");
    expect(body).toMatch(/\[[A-Za-z]/);
  });

  it("keeps [Company] and [Tool] when the report does not know them", () => {
    const body = fillTemplate("ai-notice", { company: "", tool: " " });
    expect(body).toContain("[Company]");
    expect(body).toContain("[Tool]");
  });

  it("puts a company name in as text: a name that looks like a placeholder or markup is not interpreted", () => {
    const body = fillTemplate("ai-notice", { company: "[Tool] <b>x</b> $&", tool: "T" });
    expect(body).toContain("[Tool] <b>x</b> $&");
  });
});

describe("templates respect the role", () => {
  const ROLES = EXPECTED_ROLES; // the producer's list, so a new role is checked too
  it("never offers a provider, or a business that is both, the vendor request", () => {
    let offeredToDeployer = 0;
    for (const id of IDS)
      for (const role of ROLES) {
        const ids = templatesFor(id, role);
        if (role === "provider" || role === "both")
          expect(ids, `${id}/${role}`).not.toContain("vendor-request");
        if (role === "deployer" && ids.includes("vendor-request")) offeredToDeployer += 1;
      }
    // Positive control: the deployer does get it, so the check above can fail.
    expect(offeredToDeployer).toBeGreaterThan(0);
  });
});
