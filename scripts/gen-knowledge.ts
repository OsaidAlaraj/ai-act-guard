// Generates packages/engine/src/knowledge/aia-2026-11-coverage.ts from the consolidated text of
// Reg. (EU) 2024/1689 of 27 July 2026 (CELEX 02024R1689-20260727, as plain text).
// Law text is copied by this script, never retyped. Usage:
//   pnpm exec tsx scripts/gen-knowledge.ts <consolidated.txt>
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "http://data.europa.eu/eli/reg/2024/1689/2026-07-27";
const input = process.argv[2];
if (!input) throw new Error("Give the path of the consolidated text file");
const lines = readFileSync(input, "utf8").split(/\r?\n/);

/** A label alone on its line ("1.", "(a)", "1a.") belongs with the next line. */
const LABEL = /^(\d+[a-z]?\.|\([a-z0-9]+\))$/;
const MARK = /^[►▼][A-Z0-9]+$/;

function clean(block: string[]): string {
  const out: string[] = [];
  let label = "";
  for (const raw of block) {
    const line = raw.trim();
    if (!line || MARK.test(line) || /^—+$/.test(line)) continue;
    if (LABEL.test(line)) {
      label = line;
      continue;
    }
    out.push(label ? `${label} ${line}` : line);
    label = "";
  }
  return out.join("\n");
}

const isStop = (line: string) => /^\s*(CHAPTER|SECTION|ANNEX) /.test(line);

function article(n: number): { title: string; text: string } {
  const at = lines.findIndex((l) => l.trim() === `Article ${n}`);
  if (at < 0) throw new Error(`Article ${n} not found`);
  let end = at + 2;
  while (end < lines.length && !/^Article \d+$/.test(lines[end]!.trim()) && !isStop(lines[end]!)) {
    end += 1;
  }
  return { title: lines[at + 1]!.trim(), text: clean(lines.slice(at + 2, end)) };
}

function annex(name: string): string[] {
  const at = lines.findIndex((l) => l.trim() === `ANNEX ${name}`);
  if (at < 0) throw new Error(`Annex ${name} not found`);
  let end = at + 1;
  while (end < lines.length && !/^ANNEX [IVX]+$/.test(lines[end]!.trim())) end += 1;
  return lines.slice(at + 1, end);
}

interface Entry {
  id: string;
  title: string;
  text: string;
  appliesFrom?: string;
}
const entries: Entry[] = [];

const HIGH_RISK_FROM = "2027-12-02";
for (const [n, from] of [
  [17, HIGH_RISK_FROM],
  [18, HIGH_RISK_FROM],
  [19, HIGH_RISK_FROM],
  [20, HIGH_RISK_FROM],
  [21, HIGH_RISK_FROM],
  [43, "2026-08-02"],
  [47, "2026-08-02"],
  [48, "2026-08-02"],
  [72, "2026-08-02"],
  [73, "2026-08-02"],
  [85, "2026-08-02"],
] as const) {
  const a = article(n);
  entries.push({
    id: `AIA-Art${n}`,
    title: `Article ${n}: ${a.title}`,
    text: a.text,
    appliesFrom: from,
  });
}

// Annex III by point: the whole annex stays as it is in the main list; each area is cited alone.
const iii = clean(annex("III")).split("\n");
const heads = iii.flatMap((l, i) => (/^[1-8]\. /.test(l) ? [i] : []));
heads.forEach((start, k) => {
  const point = iii[start]![0]!;
  // Point 4 is already in the hiring list.
  if (point === "4") return;
  entries.push({
    id: `AIA-AnnexIII-${point}`,
    title: `Annex III, point ${point}: ${iii[start]!.replace(/^\d\.\s*/, "").replace(/[:,].*$/, "")}`,
    text: iii.slice(start, heads[k + 1] ?? iii.length).join("\n"),
    appliesFrom: HIGH_RISK_FROM,
  });
});

/** One definition of Article 3, by its number: the label line, then the text. */
function definition(n: number | string): string {
  const at = lines.findIndex((l) => l.trim() === `(${n})`);
  if (at < 0) throw new Error(`Definition (${n}) not found`);
  return clean([lines[at + 1]!]);
}
for (const [n, name] of [
  [35, "biometric identification"],
  [41, "remote biometric identification system"],
  [63, "general-purpose AI model"],
  [64, "high-impact capabilities"],
  [65, "systemic risk"],
  [66, "general-purpose AI system"],
  [68, "downstream provider"],
] as const) {
  entries.push({
    id: `AIA-Art3-${n}`,
    title: `Article 3(${n}): definition of '${name}'`,
    text: definition(n),
    appliesFrom: "2025-02-02",
  });
}

// General-purpose AI models: the duties apply from 2 August 2025 (Article 113(b), Chapter V).
for (const n of [51, 52, 53, 54, 55] as const) {
  const a = article(n);
  entries.push({
    id: `AIA-Art${n}`,
    title: `Article ${n}: ${a.title}`,
    text: a.text,
    appliesFrom: "2025-08-02",
  });
}

// Fines for providers of general-purpose models (Article 101): the Commission's powers start on
// 2 August 2026 (Article 113, general date).
{
  const a = article(101);
  entries.push({
    id: "AIA-Art101",
    title: `Article 101: ${a.title}`,
    text: a.text,
    appliesFrom: "2026-08-02",
  });
}

/** One numbered paragraph of an article. */
function paragraph(n: number, p: number): string {
  const rows = article(n).text.split("\n");
  const start = rows.findIndex((r) => r.startsWith(`${p}. `));
  if (start < 0) throw new Error(`Article ${n}(${p}) not found`);
  const end = rows.findIndex((r, i) => i > start && /^\d+[a-z]?\. /.test(r));
  return rows.slice(start, end < 0 ? undefined : end).join("\n");
}
entries.push({
  id: "AIA-Art111-3",
  title: "Article 111(3): general-purpose models already on the market",
  text: paragraph(111, 3),
  appliesFrom: "2025-08-02",
});

// Small and medium-sized businesses, and small mid-caps (SMCs): the Act's own definitions.
for (const [n, id, name] of [
  ["14a", "AIA-Art3-14a", "SME"],
  ["14b", "AIA-Art3-14b", "SMC"],
] as const) {
  entries.push({
    id,
    title: `Article 3(${n}): definition of '${name}'`,
    text: definition(n),
    appliesFrom: "2025-02-02",
  });
}
entries.push({
  id: "AIA-Art50-7",
  title: "Article 50(7): codes of practice on marking and labelling",
  text: paragraph(50, 7),
  appliesFrom: "2026-08-02",
});

entries.push({
  id: "AIA-AnnexI",
  title: "Annex I: list of Union harmonisation legislation",
  text: clean(annex("I")),
  appliesFrom: "2028-08-02",
});

const body = entries
  .map(
    (e) => `  {
    id: ${JSON.stringify(e.id)},
    title: ${JSON.stringify(e.title)},
    text: ${JSON.stringify(e.text)},
    binding: true,
    ${e.appliesFrom ? `appliesFrom: ${JSON.stringify(e.appliesFrom)},\n    ` : ""}sourceUrl: ${JSON.stringify(SOURCE)},
  },`,
  )
  .join("\n");

writeFileSync(
  new URL("../packages/engine/src/knowledge/aia-2026-11-coverage.ts", import.meta.url),
  `// Stryker disable all: law text is data.
// GENERATED by scripts/gen-knowledge.ts from the consolidated text of Reg. (EU) 2024/1689 of
// 27 July 2026 (${SOURCE}), which includes Reg. (EU) 2026/1744. Law text is copied by script, never
// retyped. Do not edit by hand.
import type { Provision } from "../ports";

export const COVERAGE_PROVISIONS: readonly Provision[] = [
${body}
];
`,
);
console.log(`wrote ${entries.length} provisions`);
