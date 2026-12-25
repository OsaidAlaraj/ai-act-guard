// Proves that the provisions T-052 copied into the knowledge base say what the official consolidated
// text says. Network: one read-only GET of the public Publications Office copy of Reg. (EU) 2024/1689
// as of 27 July 2026. Not part of `pnpm verify` (it needs the network); run it when the entries change:
//   pnpm exec tsx scripts/check-knowledge-copy.ts
// Method: the page is reduced to plain text, whitespace, dashes and quotes are normalised on both
// sides, and every paragraph of every entry in aia-2026-11-gaps.ts must appear in it as written.
import { GAP_PROVISIONS } from "../packages/engine/src/knowledge/aia-2026-11-gaps";

const SOURCE = "https://publications.europa.eu/resource/celex/02024R1689-20260727";

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

/** Whitespace, dashes, quotes and the amendment markers the consolidated text carries. */
const norm = (s: string) =>
  s
    .replace(/[▼►◄][A-Z0-9]*/g, " ")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim();

const response = await fetch(SOURCE, {
  headers: { Accept: "application/xhtml+xml", "Accept-Language": "eng" },
});
if (!response.ok) throw new Error(`${SOURCE}: HTTP ${response.status}`);
const html = await response.text();
const page = norm(
  decode(
    html
      .replace(/<head>[\s\S]*?<\/head>/, "")
      .replace(/<(p|div|tr|li|h\d|table|br)[^>]*>/gi, "\n")
      .replace(/<\/(td|th)>/gi, " ")
      .replace(/<[^>]+>/g, ""),
  ),
);
if (page.length < 200_000) throw new Error(`the page looks wrong: only ${page.length} characters`);

let paragraphs = 0;
const differences: string[] = [];
for (const provision of GAP_PROVISIONS) {
  for (const line of provision.text.split("\n")) {
    const text = norm(line);
    if (!text) continue;
    paragraphs += 1;
    if (!page.includes(text)) differences.push(`${provision.id}: ${line.slice(0, 90)}`);
  }
}
console.log(
  `entries ${GAP_PROVISIONS.length}, paragraphs ${paragraphs}, differences ${differences.length}`,
);
for (const d of differences) console.log(`  DIFFERS ${d}`);
// A control that must fail: a sentence the Act does not contain.
const control = norm("Providers shall appoint a pink elephant as authorised representative.");
console.log(`control (must be false): ${page.includes(control)}`);
process.exitCode = differences.length || page.includes(control) ? 1 : 0;
