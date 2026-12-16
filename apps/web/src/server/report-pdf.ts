// The report as a PDF: the same sections as on screen, laid out for paper.
import type { Block, ReportSection } from "@aag/engine";
import { PROVISIONS_2026_11 } from "@aag/engine";
import {
  Circle,
  Document,
  Font,
  Link,
  Page,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createElement as h, type ReactNode } from "react";

export const PDF_FOOTER = "AI-generated indicative assessment, not legal advice.";

// The site's own typeface, so the paper copy reads like the screen. The files ship with the
// @fontsource package; react-pdf reads them from disk.
// The server runs from apps/web, where pnpm links the package; tests run from the repository root.
// next.config lists the files so a deployment ships them too.
const fonts = [
  join(process.cwd(), "node_modules", "@fontsource", "ibm-plex-sans", "files"),
  join(process.cwd(), "apps", "web", "node_modules", "@fontsource", "ibm-plex-sans", "files"),
].find((dir) => existsSync(dir))!;
const plex = (weight: number) => join(fonts, `ibm-plex-sans-latin-${weight}-normal.woff`);
Font.register({
  family: "IBM Plex Sans",
  fonts: [
    { src: plex(400), fontWeight: 400 },
    { src: plex(500), fontWeight: 500 },
    { src: plex(600), fontWeight: 600 },
  ],
});
// Words are broken only at the margin, never mid-word with a hyphen.
Font.registerHyphenationCallback((word) => [word]);

const INK = "#161513";
const MUTED = "#57554f";
const LINE = "#e4e3de";
const ACCENT = "#ff4d24";

const styles = StyleSheet.create({
  page: { padding: "52 56 68 56", fontSize: 10, color: INK, fontFamily: "IBM Plex Sans" },
  brand: { flexDirection: "row", alignItems: "center", marginBottom: 26 },
  brandName: { fontSize: 10, fontWeight: 600, marginLeft: 6 },
  kicker: { fontSize: 10, color: MUTED, marginBottom: 4 },
  title: { fontSize: 26, fontWeight: 600, marginBottom: 6 },
  intro: { fontSize: 10, color: MUTED, lineHeight: 1.45, marginBottom: 6, maxWidth: 380 },
  section: {
    fontSize: 14,
    fontWeight: 600,
    marginTop: 26,
    marginBottom: 10,
    paddingTop: 12,
    borderTop: `1 solid ${LINE}`,
  },
  // Not on the page: a page-wide line height breaks the layout of the fixed footer.
  item: { marginBottom: 10 },
  line: { fontSize: 10, lineHeight: 1.45 },
  heading: { fontSize: 10.5, fontWeight: 600, marginBottom: 2 },
  source: { color: MUTED, fontSize: 8, marginTop: 3 },
  sourceLink: { color: MUTED, textDecoration: "none" },
  copy: {
    border: `1 solid ${LINE}`,
    backgroundColor: "#f3f3f1",
    borderRadius: 6,
    padding: 12,
    lineHeight: 1.45,
    marginBottom: 10,
  },
  footer: {
    position: "absolute",
    bottom: 28,
    left: 56,
    right: 56,
    paddingTop: 8,
    borderTop: `1 solid ${LINE}`,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: MUTED,
  },
});

function sources(ids: readonly string[]): ReactNode {
  return h(
    Text,
    { style: styles.source },
    ...ids.flatMap((id, i) => {
      const found = PROVISIONS_2026_11.find((p) => p.id === id);
      const kind = found?.binding ? "binding" : "guidance";
      const link = h(
        Link,
        { key: id, src: found?.sourceUrl ?? "", style: styles.sourceLink },
        `${found?.title ?? id} [${kind}]`,
      );
      return i ? ["; ", link] : ["Sources: ", link];
    }),
  );
}

function block(b: Block, key: number): ReactNode {
  if (b.type === "text") return h(Text, { key, style: [styles.item, styles.line] }, b.text);
  if (b.type === "copy")
    return h(View, { key, style: styles.copy, wrap: false }, h(Text, null, b.text));
  return h(
    View,
    { key, style: styles.item, wrap: false },
    h(Text, { style: styles.heading }, b.heading),
    ...b.lines.map((line, i) => h(Text, { key: i, style: styles.line }, line)),
    b.sources ? sources(b.sources) : null,
  );
}

export function reportPdf(tool: string, sections: readonly ReportSection[]): Promise<Buffer> {
  const page = h(
    Page,
    { size: "A4", style: styles.page },
    h(
      View,
      { style: styles.brand },
      h(
        Svg,
        { width: 16, height: 16, viewBox: "0 0 24 24" },
        h(Circle, { cx: 12, cy: 12, r: 8.5, stroke: ACCENT, strokeWidth: 5, fill: "none" }),
      ),
      h(Text, { style: styles.brandName }, "AI Act Guard"),
    ),
    h(Text, { style: styles.kicker }, "AI Act report"),
    h(Text, { style: styles.title }, tool),
    h(
      Text,
      { style: styles.intro },
      "Which EU AI Act rules apply to this tool, why, and what to do next. Every verdict names its reason and its source.",
    ),
    ...sections.map((section) =>
      h(
        View,
        { key: section.id },
        h(Text, { style: styles.section, minPresenceAhead: 60 }, section.title),
        ...section.blocks.map(block),
      ),
    ),
    h(
      View,
      { style: styles.footer, fixed: true },
      h(Text, null, PDF_FOOTER),
      h(Text, {
        render: ({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`,
      }),
    ),
  );
  return renderToBuffer(h(Document, { title: `AI Act report: ${tool}` }, page));
}
