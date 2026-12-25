import { describe, expect, it } from "vitest";
import { changesSince, parseSnapshot, snapshotOf, type Lookup, type Snapshot } from "./changes";
import { evaluateFullRules } from "./full/rules";
import { FULL_SCENARIOS } from "./full/scenarios";
import { PROVISIONS_2026_11, type Provision } from "./index";

const H1 = FULL_SCENARIOS.find((s) => s.id === "H1")!.facts;
const real: Lookup = (id) => PROVISIONS_2026_11.find((p) => p.id === id);
const withChange =
  (id: string, change: Partial<Provision>): Lookup =>
  (x) =>
    x === id ? { ...real(x)!, ...change } : real(x);
const taken = (facts = H1) => snapshotOf(evaluateFullRules(facts), real, "2026.11");
const firstCited = (snap: Snapshot) => Object.keys(snap.sources)[0]!;

describe("changesSince", () => {
  it("nothing changed means nothing flagged", () => {
    expect(changesSince(taken(), H1, real)).toEqual({ rules: [], sources: [] });
  });

  it("flags a changed verdict, from and to", () => {
    const snap = taken();
    const [id, rule] = Object.entries(snap.rules).find(([, r]) => r.verdict === "applies")!;
    const edited: Snapshot = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, verdict: "does-not-apply" } },
    };
    const found = changesSince(edited, H1, real).rules.find((r) => r.ruleId === id)!;
    expect(found).toMatchObject({ kind: "verdict", from: "does-not-apply", to: "applies" });
  });

  it("flags a changed date and a changed wording, naming the rules that cite it", () => {
    const snap = taken();
    const dated = Object.keys(snap.sources).find((id) => real(id)?.appliesFrom)!;
    const date = changesSince(snap, H1, withChange(dated, { appliesFrom: "2031-01-01" }));
    expect(date.sources).toEqual([
      expect.objectContaining({ id: dated, kinds: ["date"], toDate: "2031-01-01" }),
    ]);
    expect(date.sources[0]!.fromDate).toBe(real(dated)!.appliesFrom);
    expect(date.sources[0]!.ruleIds.length).toBeGreaterThan(0);
    expect(date.rules.every((r) => r.kind === "source")).toBe(true);

    const id = firstCited(snap);
    const text = changesSince(snap, H1, withChange(id, { text: `${real(id)!.text} (amended)` }));
    expect(text.sources).toEqual([expect.objectContaining({ id, kinds: ["wording"] })]);
  });

  it("flags a change of the rule's own date, which comes from the engine and not a provision", () => {
    const snap = taken();
    const [id, rule] = Object.entries(snap.rules).find(([, r]) => r.appliesFrom)!;
    const edited: Snapshot = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, appliesFrom: "2031-05-05" } },
    };
    expect(changesSince(edited, H1, real).rules).toEqual([
      expect.objectContaining({
        ruleId: id,
        kind: "date",
        fromDate: "2031-05-05",
        toDate: rule.appliesFrom,
      }),
    ]);
  });

  it("keeps both when wording and date change together", () => {
    const snap = taken();
    const id = Object.keys(snap.sources).find((x) => real(x)?.appliesFrom)!;
    const both = changesSince(
      snap,
      H1,
      withChange(id, { text: "other words", appliesFrom: "2031-01-01" }),
    );
    expect(both.sources[0]!.kinds.slice().sort()).toEqual(["date", "wording"]);
  });

  it("flags a rule that starts citing another article, with its verdict unchanged", () => {
    const snap = taken();
    const [id, rule] = Object.entries(snap.rules)[0]!;
    const fewer: Snapshot = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, cites: rule.cites.slice(1) } },
    };
    expect(changesSince(fewer, H1, real).rules).toEqual([
      expect.objectContaining({ ruleId: id, kind: "cites" }),
    ]);
  });

  it("tracks what the scope row cites, though the scope row is not a counted rule", () => {
    const snap = taken();
    const scope = evaluateFullRules(H1).find((o) => o.ruleId === "2-scope")!.citations;
    for (const id of scope) expect(Object.keys(snap.sources)).toContain(id);
    const found = changesSince(snap, H1, withChange("AIA-Art2", { text: "amended" }));
    expect(found.sources).toEqual([
      expect.objectContaining({ id: "AIA-Art2", kinds: ["wording"] }),
    ]);
    expect(found.sources[0]!.ruleIds).toContain("2-scope");
  });

  it("keeps a name for a gone rule and a title for a gone article", () => {
    const named = snapshotOf(evaluateFullRules(H1), real, "2026.11", (id) => `Name of ${id}`);
    const [id] = Object.keys(named.rules);
    expect(named.rules[id!]!.name).toBe(`Name of ${id}`);
    const { [id!]: moved, ...rest } = named.rules;
    const gone = changesSince({ ...named, rules: { ...rest, old: moved! } }, H1, real);
    expect(gone.rules.find((r) => r.ruleId === "old")).toMatchObject({
      kind: "gone",
      name: `Name of ${id}`,
    });
    expect(Object.values(named.sources).every((x) => x.title.length > 0)).toBe(true);
  });

  it("flags a provision that is gone", () => {
    const snap = taken();
    const id = firstCited(snap);
    const gone = changesSince(snap, H1, (x) => (x === id ? undefined : real(x)));
    expect(gone.sources).toEqual([expect.objectContaining({ id, kinds: ["gone"] })]);
  });

  it("flags a renamed rule as one gone and one new, whatever the rule", () => {
    const snap = taken();
    for (const id of Object.keys(snap.rules)) {
      const { [id]: moved, ...rest } = snap.rules;
      const renamed: Snapshot = { ...snap, rules: { ...rest, [`${id}-renamed`]: moved! } };
      const kinds = changesSince(renamed, H1, real).rules.map((r) => `${r.ruleId}:${r.kind}`);
      expect(kinds.sort()).toEqual([`${id}-renamed:gone`, `${id}:new`].sort());
    }
  });

  it("leaves the scope row out, as the report does", () => {
    expect(Object.keys(taken().rules)).not.toContain("2-scope");
  });
});

describe("every cited provision, changed, flags a rule", () => {
  // The set comes from the engine: every provision any scenario's result cites.
  const cases = FULL_SCENARIOS.flatMap((s) => {
    const run = evaluateFullRules(s.facts);
    const snap = snapshotOf(run, real, "2026.11");
    // From the engine's own run, so a provision missing from the snapshot fails here.
    return [...new Set(run.flatMap((o) => o.citations))].map((id) => ({ scenario: s, snap, id }));
  });

  it("covers a real number of provisions", () => {
    expect(new Set(cases.map((c) => c.id)).size).toBeGreaterThan(40);
  });

  it.each([
    ["text", (p: Provision) => ({ text: `${p.text} (amended)` })],
    [
      "date",
      (p: Provision) => ({
        appliesFrom: p.appliesFrom === "2099-01-01" ? "2098-01-01" : "2099-01-01",
      }),
    ],
    ["binding", (p: Provision) => ({ binding: !p.binding })],
  ])("a changed %s is flagged", (_name, change) => {
    for (const { scenario, snap, id } of cases) {
      const found = changesSince(snap, scenario.facts, withChange(id, change(real(id)!)));
      expect(
        found.sources.map((s) => s.id),
        `${scenario.id} ${id}`,
      ).toContain(id);
      const citers = evaluateFullRules(scenario.facts).filter((o) => o.citations.includes(id));
      if (citers.some((o) => o.ruleId !== "2-scope"))
        expect(found.rules.length, `${scenario.id} ${id}`).toBeGreaterThan(0);
    }
  });
});

describe("parseSnapshot", () => {
  it("round-trips and refuses anything else", () => {
    const snap = taken();
    expect(parseSnapshot(JSON.stringify(snap))).toEqual(snap);
    for (const bad of [
      "",
      "not json",
      "{}",
      '{"version":1}',
      '{"version":"x","rules":[],"sources":{}}',
    ])
      expect(parseSnapshot(bad)).toBeUndefined();
  });
});
