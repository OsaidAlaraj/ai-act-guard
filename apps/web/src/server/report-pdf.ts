// The report as a PDF: the same sections as on screen, laid out for paper.
import type { Block, ReportSection } from "@aag/engine";
import { PROVISIONS_2026_11 } from "@aag/engine";
import { Document, Link, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { createElement as h, type ReactNode } from "react";

export const PDF_FOOTER = "AI-generated indicative assessment, not legal advice.";

const styles = StyleSheet.create({
  page: { padding: "48 48 64 48", fontSize: 10, color: "#161513" },
  title: { fontSize: 20, marginBottom: 4 },
  section: { fontSize: 13, marginTop: 18, marginBottom: 6, fontFamily: "Helvetica-Bold" },
  // Not on the page: a page-wide line height breaks the layout of the fixed footer.
  item: { marginBottom: 8 },
  line: { fontSize: 10, lineHeight: 1.35 },
  heading: { fontFamily: "Helvetica-Bold" },
  source: { color: "#5f5d57", fontSize: 8 },
  copy: { border: "1 solid #85827a", borderRadius: 6, padding: 10 },
  footer: { position: "absolute", bottom: 28, left: 48, right: 48, fontSize: 8, color: "#5f5d57" },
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
        { key: id, src: found?.sourceUrl ?? "" },
        `${found?.title ?? id} [${kind}]`,
      );
      return i ? ["; ", link] : ["Sources: ", link];
    }),
  );
}

function block(b: Block, key: number): ReactNode {
  if (b.type === "text") return h(Text, { key, style: [styles.item, styles.line] }, b.text);
  if (b.type === "copy") return h(View, { key, style: styles.copy }, h(Text, null, b.text));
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
    h(Text, { style: styles.title }, `AI Act report: ${tool}`),
    ...sections.map((section, i) =>
      h(
        View,
        { key: section.id },
        h(Text, { style: styles.section, minPresenceAhead: 40 }, `${i + 1}. ${section.title}`),
        ...section.blocks.map(block),
      ),
    ),
    h(Text, {
      style: styles.footer,
      fixed: true,
      render: ({ pageNumber, totalPages }) => `${PDF_FOOTER}  Page ${pageNumber} of ${totalPages}`,
    }),
  );
  return renderToBuffer(h(Document, { title: `AI Act report: ${tool}` }, page));
}
