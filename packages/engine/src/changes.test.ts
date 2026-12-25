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

const runs = new Map<string, ReturnType<typeof evaluateFullRules>>();
const runOf = (id: string) => {
  if (!runs.has(id))
    runs.set(id, evaluateFullRules(FULL_SCENARIOS.find((s) => s.id === id)!.facts));
  return runs.get(id)!;
};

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
  ])(
    "a changed %s is flagged",
    (_name, change) => {
      for (const { scenario, snap, id } of cases) {
        const found = changesSince(snap, scenario.facts, withChange(id, change(real(id)!)));
        expect(
          found.sources.map((s) => s.id),
          `${scenario.id} ${id}`,
        ).toContain(id);
        const citers = runOf(scenario.id).filter((o) => o.citations.includes(id));
        if (citers.some((o) => o.ruleId !== "2-scope"))
          expect(found.rules.length, `${scenario.id} ${id}`).toBeGreaterThan(0);
      }
      // Every cited provision of every scenario: slow only while mutation testing instruments it.
    },
    120_000,
  );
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

describe("parseSnapshot, each refusal on its own", () => {
  const good = {
    version: "2026.11",
    rules: { a: { verdict: "applies", name: "A", appliesFrom: "2027-01-01", cites: ["x"] } },
    sources: { x: { fp: "f", title: "T", from: "2027-01-01", binding: true } },
  };
  const edit = (change: (s: typeof good) => void) => {
    const copy = JSON.parse(JSON.stringify(good)) as typeof good;
    change(copy);
    return JSON.stringify(copy);
  };
  it("keeps every optional field it is given", () => {
    expect(parseSnapshot(JSON.stringify(good))).toEqual(good);
  });
  it.each([
    ["null", "null"],
    ["an array", "[]"],
    ["a number version", edit((s) => ((s as { version: unknown }).version = 1))],
    ["a version of 2000 characters", edit((s) => (s.version = "v".repeat(2_000)))],
    ["a bad verdict", edit((s) => ((s.rules.a as { verdict: string }).verdict = "yes"))],
    ["a null rule", edit((s) => ((s.rules as Record<string, unknown>).a = null))],
    ["cites that are not a list", edit((s) => ((s.rules.a as { cites: unknown }).cites = "x"))],
    [
      "a cite that is not text",
      edit((s) => ((s.rules.a as { cites: unknown[] }).cites = ["x", 1])),
    ],
    ["a name that is not text", edit((s) => ((s.rules.a as { name: unknown }).name = 5))],
    [
      "a rule date that is not text",
      edit((s) => ((s.rules.a as { appliesFrom: unknown }).appliesFrom = 5)),
    ],
    ["a source with no fingerprint", edit((s) => delete (s.sources.x as { fp?: string }).fp)],
    ["a source with no title", edit((s) => delete (s.sources.x as { title?: string }).title)],
    [
      "a binding that is not a boolean",
      edit((s) => ((s.sources.x as { binding: unknown }).binding = "yes")),
    ],
    ["a source date that is not text", edit((s) => ((s.sources.x as { from: unknown }).from = 5))],
    ["a null source", edit((s) => ((s.sources as Record<string, unknown>).x = null))],
    ["text of 2000 characters", edit((s) => (s.sources.x.title = "t".repeat(2_000)))],
    [
      "a __proto__ rule",
      '{"version":"v","rules":{"__proto__":{"verdict":"applies","cites":[]}},"sources":{}}',
    ],
    [
      "a __proto__ source",
      '{"version":"v","rules":{},"sources":{"__proto__":{"fp":"f","title":"t","binding":true}}}',
    ],
    ["200,001 characters", JSON.stringify({ ...good, pad: "p".repeat(200_000) })],
  ])("refuses %s", (_name, json) => {
    expect(parseSnapshot(json)).toBeUndefined();
  });
  it("accepts text of 1999 characters and drops nothing else", () => {
    const json = edit((s) => (s.sources.x.title = "t".repeat(1_999)));
    expect(parseSnapshot(json)?.sources.x?.title).toHaveLength(1_999);
  });
});

describe("what changesSince says about rules and sources", () => {
  it("compares cites as sets of the same size, not just by length", () => {
    const snap = taken();
    const [id, rule] = Object.entries(snap.rules).find(([, r]) => r.cites.length > 1)!;
    const swapped: Snapshot = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, cites: [...rule.cites.slice(1), "AIA-Elsewhere"] } },
    };
    expect(changesSince(swapped, H1, real).rules).toEqual([
      expect.objectContaining({ ruleId: id, kind: "cites" }),
    ]);
    const reordered: Snapshot = {
      ...snap,
      rules: { ...snap.rules, [id]: { ...rule, cites: [...rule.cites].reverse() } },
    };
    expect(changesSince(reordered, H1, real)).toEqual({ rules: [], sources: [] });
  });

  it("names a binding change, and lists only the rules that cite the article", () => {
    const snap = taken();
    const id = Object.keys(snap.sources).find((x) => x !== "AIA-Art2")!;
    const found = changesSince(snap, H1, withChange(id, { binding: !real(id)!.binding }));
    expect(found.sources).toEqual([expect.objectContaining({ id, kinds: ["binding"] })]);
    const expected = Object.entries(snap.rules)
      .filter(([, r]) => r.cites.includes(id))
      .map(([ruleId]) => ruleId);
    const scope = evaluateFullRules(H1).some(
      (o) => o.ruleId === "2-scope" && o.citations.includes(id),
    );
    expect([...found.sources[0]!.ruleIds].sort()).toEqual(
      [...expected, ...(scope ? ["2-scope"] : [])].sort(),
    );
  });

  it("gives no dates for a change of wording alone, and no date from a gone article", () => {
    const snap = taken();
    const id = Object.keys(snap.sources).find((x) => real(x)?.appliesFrom)!;
    const words = changesSince(snap, H1, withChange(id, { text: "other" })).sources[0]!;
    expect(words.fromDate).toBeUndefined();
    expect(words.toDate).toBeUndefined();
    const gone = changesSince(snap, H1, (x) => (x === id ? undefined : real(x))).sources[0]!;
    expect(gone.toDate).toBeUndefined();
  });

  it("keeps only what it can look up when taking a snapshot", () => {
    const snap = snapshotOf(
      evaluateFullRules(H1),
      (x) => (x === "AIA-Art3-1" ? undefined : real(x)),
      "v",
    );
    expect(Object.keys(snap.sources)).not.toContain("AIA-Art3-1");
    expect(Object.keys(snap.sources).length).toBeGreaterThan(10);
  });
});
