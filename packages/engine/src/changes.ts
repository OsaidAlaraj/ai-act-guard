// What a saved report rested on, and what has moved since (T-051). Pure: no clock, no storage.
// The rules compared are the engine's own (`evaluateFullRules`), never a list typed here.
import type { Answers } from "./facts";
import { evaluateFullRules, type FullObligation } from "./full/rules";
import { LEGAL_CONTENT_VERSION, PROVISIONS_2026_11 } from "./knowledge/aia-2026-11";
import type { StepVerdict } from "./legal-test";
import type { Provision } from "./ports";

/** The row the report leaves out of its count; its citations are still tracked. */
const SCOPE = "2-scope";
const VERDICTS: readonly string[] = ["applies", "cannot-tell", "does-not-apply"];
const MAX_SNAPSHOT_CHARS = 200_000;

export interface SnapshotRule {
  readonly verdict: StepVerdict;
  readonly name?: string;
  readonly appliesFrom?: string;
  readonly cites: readonly string[];
}
export interface SnapshotSource {
  /** A hash of the provision's text. */
  readonly fp: string;
  readonly title: string;
  readonly from?: string;
  readonly binding: boolean;
}
export interface Snapshot {
  readonly version: string;
  readonly rules: Readonly<Record<string, SnapshotRule>>;
  readonly sources: Readonly<Record<string, SnapshotSource>>;
}
export type Lookup = (id: string) => Provision | undefined;

export interface RuleChange {
  readonly ruleId: string;
  readonly name?: string | undefined;
  /** `verdict` wins over `date`, `cites` and `source`: one line per rule, the loudest first. */
  readonly kind: "verdict" | "date" | "cites" | "source" | "new" | "gone";
  readonly from?: StepVerdict;
  readonly to?: StepVerdict;
  readonly fromDate?: string | undefined;
  readonly toDate?: string | undefined;
}
export interface SourceChange {
  readonly id: string;
  readonly title: string;
  readonly kinds: readonly ("wording" | "date" | "binding" | "gone")[];
  readonly fromDate?: string | undefined;
  readonly toDate?: string | undefined;
  /** Rules (the scope row included) that cite it, now or when saved. */
  readonly ruleIds: readonly string[];
}

const byId = new Map(PROVISIONS_2026_11.map((p) => [p.id, p]));
const current: Lookup = (id) => byId.get(id);

/** cyrb53: a small pure hash, enough to notice that words changed. Not for security. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** What the engine's results rest on, for saving beside a report. */
export function snapshotOf(
  obligations: readonly FullObligation[],
  lookup: Lookup = current,
  version: string = LEGAL_CONTENT_VERSION,
  nameOf?: (ruleId: string) => string,
): Snapshot {
  const rules: Record<string, SnapshotRule> = {};
  const sources: Record<string, SnapshotSource> = {};
  for (const o of obligations) {
    if (o.ruleId !== SCOPE) {
      rules[o.ruleId] = {
        verdict: o.verdict,
        ...(nameOf ? { name: nameOf(o.ruleId) } : {}),
        ...(o.appliesFrom ? { appliesFrom: o.appliesFrom } : {}),
        cites: [...o.citations],
      };
    }
    for (const id of o.citations) {
      const p = lookup(id);
      if (p && !sources[id]) {
        sources[id] = {
          fp: hash(p.text),
          title: p.title,
          ...(p.appliesFrom ? { from: p.appliesFrom } : {}),
          binding: p.binding,
        };
      }
    }
  }
  return { version, rules, sources };
}

const isText = (x: unknown): x is string => typeof x === "string" && x.length < 2_000;

/** The snapshot in `json`, or nothing when it is empty, broken or not the expected shape. */
export function parseSnapshot(json: string): Snapshot | undefined {
  if (json.length === 0 || json.length > MAX_SNAPSHOT_CHARS) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    return undefined;
  }
  const record = (x: unknown): Record<string, unknown> | undefined =>
    x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : undefined;
  const top = record(data);
  const rawRules = record(top?.rules);
  const rawSources = record(top?.sources);
  if (!top || !isText(top.version) || !rawRules || !rawSources) return undefined;
  const rules: Record<string, SnapshotRule> = {};
  for (const [id, raw] of Object.entries(rawRules)) {
    const r = record(raw);
    if (id === "__proto__" || !r || !VERDICTS.includes(r.verdict as string)) return undefined;
    if (!Array.isArray(r.cites) || !r.cites.every(isText)) return undefined;
    if (r.name !== undefined && !isText(r.name)) return undefined;
    if (r.appliesFrom !== undefined && !isText(r.appliesFrom)) return undefined;
    rules[id] = {
      verdict: r.verdict as StepVerdict,
      ...(r.name !== undefined ? { name: r.name as string } : {}),
      ...(r.appliesFrom !== undefined ? { appliesFrom: r.appliesFrom as string } : {}),
      cites: r.cites as string[],
    };
  }
  const sources: Record<string, SnapshotSource> = {};
  for (const [id, raw] of Object.entries(rawSources)) {
    const s = record(raw);
    if (id === "__proto__" || !s || !isText(s.fp) || !isText(s.title)) return undefined;
    if (typeof s.binding !== "boolean") return undefined;
    if (s.from !== undefined && !isText(s.from)) return undefined;
    sources[id] = {
      fp: s.fp,
      title: s.title,
      binding: s.binding,
      ...(s.from !== undefined ? { from: s.from as string } : {}),
    };
  }
  return { version: top.version, rules, sources };
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);

/** Which rules and which sources differ from the snapshot, working today's answers out again. */
export function changesSince(
  snapshot: Snapshot,
  answers: Answers,
  lookup: Lookup = current,
): { rules: RuleChange[]; sources: SourceChange[] } {
  const now = evaluateFullRules(answers);
  const citers = (id: string): string[] => [
    ...new Set([
      ...now.filter((o) => o.citations.includes(id)).map((o) => o.ruleId),
      ...Object.entries(snapshot.rules)
        .filter(([, r]) => r.cites.includes(id))
        .map(([ruleId]) => ruleId),
    ]),
  ];

  const sources: SourceChange[] = [];
  for (const [id, was] of Object.entries(snapshot.sources)) {
    const p = lookup(id);
    const kinds: SourceChange["kinds"][number][] = [];
    if (!p) kinds.push("gone");
    else {
      if (hash(p.text) !== was.fp) kinds.push("wording");
      if ((p.appliesFrom ?? null) !== (was.from ?? null)) kinds.push("date");
      if (p.binding !== was.binding) kinds.push("binding");
    }
    if (kinds.length === 0) continue;
    sources.push({
      id,
      title: was.title,
      kinds,
      ...(kinds.includes("date") ? { fromDate: was.from, toDate: p?.appliesFrom } : {}),
      ruleIds: citers(id),
    });
  }
  const moved = new Set(sources.map((s) => s.id));

  const rules: RuleChange[] = [];
  const seen = new Set<string>();
  for (const o of now) {
    if (o.ruleId === SCOPE) continue;
    seen.add(o.ruleId);
    const was = snapshot.rules[o.ruleId];
    if (!was) {
      rules.push({ ruleId: o.ruleId, kind: "new" });
    } else if (was.verdict !== o.verdict) {
      rules.push({
        ruleId: o.ruleId,
        name: was.name,
        kind: "verdict",
        from: was.verdict,
        to: o.verdict,
      });
    } else if ((was.appliesFrom ?? null) !== (o.appliesFrom ?? null)) {
      rules.push({
        ruleId: o.ruleId,
        name: was.name,
        kind: "date",
        fromDate: was.appliesFrom,
        toDate: o.appliesFrom,
      });
    } else if (!same(was.cites, o.citations)) {
      rules.push({ ruleId: o.ruleId, name: was.name, kind: "cites" });
    } else if ([...was.cites, ...o.citations].some((id) => moved.has(id))) {
      rules.push({ ruleId: o.ruleId, name: was.name, kind: "source" });
    }
  }
  for (const [ruleId, was] of Object.entries(snapshot.rules)) {
    if (!seen.has(ruleId)) rules.push({ ruleId, name: was.name, kind: "gone", from: was.verdict });
  }
  return { rules, sources };
}
