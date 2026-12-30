// The report as a PDF: the same sections as on screen, laid out for paper.
import { PRODUCT_NAME } from "../lib/brand";
import type { Block, GuideLine, ReportSection } from "@aag/engine";
import { ANSWER_LABEL, ANSWER_MEANING, PROVISIONS_2026_11 } from "@aag/engine";
import {
  Rect,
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
import { readable, SCOPE_TITLE } from "../lib/report-view";
import { sourceLabel } from "../lib/source-label";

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
const ACCENT = "#b8481f";
const ACCENT_TEXT = "#9c3a17";
const SOFT = "#f3f3f1";

const styles = StyleSheet.create({
  page: { padding: "50 56 70 56", fontSize: 9.5, color: INK, fontFamily: "IBM Plex Sans" },
  kicker: {
    textTransform: "uppercase",
    fontSize: 8,
    letterSpacing: 1.1,
    color: ACCENT_TEXT,
    fontWeight: 600,
    marginBottom: 4,
  },
  h1: { fontSize: 20, fontWeight: 600, marginBottom: 10 },
  h2: { fontSize: 14, fontWeight: 600, marginBottom: 8 },
  muted: { color: MUTED },
  line: { fontSize: 9.5, lineHeight: 1.45 },
  section: { marginTop: 14 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 7,
    borderBottom: `1 solid ${LINE}`,
  },
  rowMain: { flex: 1, paddingRight: 12 },
  rowTitle: { fontSize: 10, fontWeight: 600 },
  rowText: { fontSize: 8.5, color: MUTED, lineHeight: 1.4, marginTop: 2 },
  tag: {
    fontSize: 8,
    fontWeight: 600,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  tagApplies: { backgroundColor: INK, color: "#ffffff" },
  tagOpen: { border: `1 dashed ${ACCENT}`, color: INK },
  tagNo: { border: "1 solid #85827a", color: INK },
  chip: {
    fontSize: 8,
    color: ACCENT_TEXT,
    backgroundColor: "#ffe7df",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  letter: { fontSize: 9.5, lineHeight: 1.4 },
  summaryLine: { fontSize: 15, marginBottom: 4 },
  copy: {
    border: `1 solid ${LINE}`,
    backgroundColor: SOFT,
    borderRadius: 6,
    padding: 12,
    lineHeight: 1.45,
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  gridCell: {
    width: "48%",
    marginRight: "2%",
    paddingVertical: 5,
    borderBottom: `1 solid ${LINE}`,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  note: {
    borderLeft: `4 solid ${ACCENT}`,
    backgroundColor: "#fff4f0",
    padding: "12 14",
    marginBottom: 16,
  },
  source: { color: MUTED, fontSize: 7.5, marginTop: 3 },
  sourceLink: { color: MUTED, textDecoration: "none" },
  coverTop: {
    height: 520,
    backgroundColor: INK,
    borderBottom: `14 solid ${ACCENT}`,
    padding: "56 56 52 56",
    justifyContent: "space-between",
  },
  coverBrandName: { fontSize: 11, fontWeight: 600, marginLeft: 7, color: "#ffffff" },
  coverKicker: { fontSize: 10, letterSpacing: 1.4, color: ACCENT, marginBottom: 8 },
  coverTitle: { fontSize: 40, fontWeight: 600, color: "#ffffff", lineHeight: 1.08 },
  coverSub: { fontSize: 11, color: "#b9b6ad", marginTop: 10 },
  coverStripe: { height: 0 },
  coverBody: { padding: "30 56 0 56" },
  coverLead: { fontSize: 15, fontWeight: 600, lineHeight: 1.3, maxWidth: 420, marginBottom: 10 },
  coverCounts: { flexDirection: "row", marginTop: 14 },
  coverCount: { marginRight: 34 },
  answer: { flexDirection: "row", paddingVertical: 2.5, borderBottom: `1 solid ${LINE}` },
  question: { flex: 3, paddingRight: 12, fontSize: 8.5, color: MUTED, lineHeight: 1.35 },
  reply: { flex: 2, fontSize: 8.5, fontWeight: 600, lineHeight: 1.35 },
  coverNumber: { fontSize: 26, fontWeight: 600 },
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
        `${sourceLabel(found?.title ?? id)} [${kind}]`,
      );
      return i ? ["; ", link] : ["Sources: ", link];
    }),
  );
}

/** "Article 50(1)" for a provision id, the way the screen names a source. */
const cite = (id: string) => sourceLabel(PROVISIONS_2026_11.find((p) => p.id === id)?.title ?? id);

type Item = Extract<Block, { type: "item" }>;
type Guide = Extract<Block, { type: "guide" }>;
type Template = Extract<Block, { type: "template" }>;
type Checklist = Extract<Block, { type: "checklist" }>;
const items = (blocks: readonly Block[] | undefined): Item[] =>
  (blocks ?? []).filter((b): b is Item => b.type === "item");
const texts = (blocks: readonly Block[] | undefined): string[] =>
  (blocks ?? []).flatMap((b) => (b.type === "text" ? [b.text] : []));

/** The lines of a next step that have a place of their own on the page. */
const STEP_LINES = ["Who:", "Because of:", "By when:", "Rough effort:"];

/** "Applies: Telling people…" becomes its verdict and its title. */
function verdictOf(heading: string): { label: string; title: string } {
  const cut = heading.indexOf(": ");
  return { label: heading.slice(0, cut), title: heading.slice(cut + 2) };
}
const tagStyle = (label: string) =>
  label === "Applies" ? styles.tagApplies : label.startsWith("Can") ? styles.tagOpen : styles.tagNo;
const tag = (label: string) => h(Text, { style: [styles.tag, tagStyle(label)] }, label);
const lineValue = (lines: readonly string[], prefix: string) =>
  lines
    .find((l) => l.startsWith(prefix))
    ?.slice(prefix.length)
    .trim() ?? "";

const footer = (numbered: boolean) =>
  h(
    View,
    { style: styles.footer, fixed: true },
    h(Text, null, PDF_FOOTER),
    numbered
      ? h(Text, { render: ({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}` })
      : null,
  );

// Sections follow each other; a heading is never left alone at the foot of a page.
const title = (text: string, kicker?: string) =>
  h(
    View,
    { style: styles.section, minPresenceAhead: 90 },
    kicker ? h(Text, { style: styles.kicker }, kicker) : null,
    h(Text, { style: styles.h2 }, text),
  );

/** "Your answer: Question? Answer" on two lines; any other line as it is. */
function step(line: string, key: number): ReactNode {
  const cut = line.lastIndexOf("? ");
  if (!line.startsWith("Your answer: ") || cut < 0) {
    return h(Text, { key, style: styles.rowText }, line);
  }
  return h(
    View,
    { key, style: styles.answer, wrap: false },
    h(Text, { style: styles.question }, line.slice("Your answer: ".length, cut + 1)),
    h(Text, { style: styles.reply }, line.slice(cut + 2)),
  );
}

export function reportPdf(tool: string, raw: readonly ReportSection[]): Promise<Buffer> {
  const sections = readable(raw);
  const by = (id: string) => sections.find((s) => s.id === id);
  const titleOf = (id: string) => by(id)?.title ?? id;
  const verdicts = items(by("verdicts")?.blocks).map((b) => ({ ...b, ...verdictOf(b.heading) }));
  // Said in words on the cover, so it is read before readable() takes it out of the rules.
  const scope = items(raw.find((s) => s.id === "verdicts")?.blocks)
    .map((b) => verdictOf(b.heading))
    .find((v) => v.title === SCOPE_TITLE);
  const count = (label: string) => verdicts.filter((v) => v.label === label).length;
  const nApply = count("Applies");
  const nOpen = verdicts.filter((v) => v.label.startsWith("Can")).length;
  const nNo = verdicts.length - nApply - nOpen;
  const next = items(by("next")?.blocks);
  const review = next.find((b) => b.heading.startsWith("First:"));
  const tasks = next.filter((b) => /^\d+\./.test(b.heading));
  const persona = items(by("persona")?.blocks)[0];
  const lead =
    scope?.label === "Applies"
      ? "The AI Act covers this tool."
      : scope?.label === "Does not apply"
        ? "On your answers, the AI Act does not cover this tool."
        : "We can’t tell yet whether the AI Act covers this tool.";

  const cover = h(
    Page,
    { size: "A4", style: { fontFamily: "IBM Plex Sans", color: INK } },
    h(
      View,
      { style: styles.coverTop },
      h(
        View,
        { style: { flexDirection: "row", alignItems: "center" } },
        h(
          Svg,
          { width: 18, height: 18, viewBox: "0 0 24 24" },
          h(Rect, { x: 1, y: 1, width: 22, height: 22, rx: 7, ry: 7, fill: "#ffffff" }),
        ),
        h(Text, { style: styles.coverBrandName }, `${PRODUCT_NAME}`),
      ),
      h(
        View,
        null,
        h(Text, { style: styles.coverKicker }, "EU AI ACT REPORT"),
        h(Text, { style: styles.coverTitle }, tool),
        h(Text, { style: styles.coverSub }, persona?.heading ?? ""),
      ),
    ),
    h(View, { style: styles.coverStripe }),
    h(
      View,
      { style: styles.coverBody },
      h(Text, { style: styles.coverLead }, lead),
      h(
        View,
        { style: styles.coverCounts },
        ...[
          [nApply, "apply"],
          [nOpen, "can’t tell yet"],
          [nNo, "don’t apply"],
        ].map(([n, label]) =>
          h(
            View,
            { key: String(label), style: styles.coverCount },
            h(Text, { style: styles.coverNumber }, String(n)),
            h(Text, { style: styles.muted }, String(label)),
          ),
        ),
      ),
    ),
    h(View, { style: styles.footer }, h(Text, null, PDF_FOOTER)),
  );

  const role = texts(by("role")?.blocks)[0] ?? "";
  const warning = review
    ? h(
        View,
        { key: "lawyer", style: styles.note, wrap: false },
        h(
          Text,
          { style: { fontSize: 11, fontWeight: 600 } },
          review.heading.replace(/^First:\s*/i, "").replace(/^h/, "H"),
        ),
        ...review.lines.map((l, i) =>
          h(Text, { key: i, style: [styles.rowText, { fontSize: 9 }] }, l),
        ),
      )
    : null;
  const summary = [
    warning,
    h(
      Text,
      {
        key: "k",
        style: [styles.kicker, { textTransform: "none", letterSpacing: 0, fontSize: 9 }],
      },
      titleOf("persona"),
    ),
    h(Text, { key: "t", style: styles.h1 }, persona?.heading ?? tool),
    ...(persona?.lines ?? []).map((l, i) => h(Text, { key: `p${i}`, style: styles.line }, l)),
    h(
      Text,
      {
        key: "rk",
        style: [
          styles.kicker,
          { marginTop: 14, textTransform: "none", letterSpacing: 0, fontSize: 9 },
        ],
      },
      titleOf("role"),
    ),
    h(Text, { key: "r", style: styles.line }, role),
    h(
      View,
      { key: "c", style: { marginTop: 18 } },
      h(
        Text,
        { style: styles.summaryLine },
        `Rules: ${nApply} apply · ${nOpen} can’t tell yet · ${nNo} don’t apply`,
      ),
    ),
    title(titleOf("next"), "DO THIS NEXT"),
    ...(tasks.length
      ? tasks.map((t) =>
          h(
            View,
            { key: t.heading, style: styles.row, wrap: false },
            h(
              View,
              { style: styles.rowMain },
              h(Text, { style: styles.rowTitle }, t.heading.replace(/^\d+\.\s*/, "")),
              h(
                Text,
                { style: styles.rowText },
                [lineValue(t.lines, "Who:"), lineValue(t.lines, "Because of:")]
                  .filter(Boolean)
                  .join(" · "),
              ),
              // Any other line of the step (what follows if a lawyer says yes) is kept.
              ...t.lines
                .filter((l) => !STEP_LINES.some((label) => l.startsWith(label)))
                .map((l, i) => h(Text, { key: `x${i}`, style: styles.rowText }, l)),
            ),
            h(
              View,
              { style: { alignItems: "flex-end" } },
              h(Text, { style: styles.chip }, lineValue(t.lines, "By when:").split(" (")[0]),
              h(Text, { style: styles.rowText }, lineValue(t.lines, "Rough effort:")),
            ),
          ),
        )
      : [h(Text, { key: "n", style: styles.line }, "Nothing to do on these answers yet.")]),
    ...(items(by("timeline")?.blocks).length
      ? [
          title(titleOf("timeline"), "DATES"),
          ...items(by("timeline")?.blocks).map((t) =>
            h(
              View,
              { key: t.heading + t.lines[0], style: styles.row, wrap: false },
              h(Text, { style: styles.rowTitle }, t.lines[0] ?? ""),
              h(Text, { style: styles.rowText }, t.heading),
            ),
          ),
        ]
      : [
          title(titleOf("timeline"), "DATES"),
          h(Text, { key: "tl-none", style: styles.rowText }, "Nothing to list here."),
        ]),
  ];

  // The banned practices differ only in their letter, so they share one reason.
  const reasonOf = (v: { lines: readonly string[] }) =>
    (v.lines[0] ?? "").replace(
      /^Your answer does not point to the practice in Article 5\(1\)\([a-z]+\)\.$/,
      "Your answers do not point to these practices in Article 5(1).",
    );
  const open = verdicts.filter((v) => v.label.startsWith("Can"));
  const applies = verdicts.filter((v) => v.label === "Applies");
  const none = verdicts.filter((v) => !v.label.startsWith("Can") && v.label !== "Applies");
  /** "Applies from …", taken from the rules section so it is said once. */
  const since = (rule: string) => {
    const from = items(by("rules")?.blocks)
      .find((b) => b.heading === rule)
      ?.lines.find((l) => l.startsWith("Applies from"));
    return from ? h(Text, { style: styles.rowText }, from) : null;
  };
  const verdictPage = [
    title(titleOf("verdicts"), "THE ANSWER, RULE BY RULE"),
    ...[...applies, ...open].map((v) =>
      h(
        View,
        { key: v.heading, style: styles.row, wrap: false },
        h(
          View,
          { style: styles.rowMain },
          h(Text, { style: styles.rowTitle }, v.title),
          h(Text, { style: styles.rowText }, v.lines[0] ?? ""),
          since(v.title),
          v.sources?.length ? sources(v.sources) : null,
        ),
        tag(v.label),
      ),
    ),
    ...(none.length
      ? [
          h(Text, { key: "nk", style: [styles.kicker, { marginTop: 16 }] }, "DO NOT APPLY"),
          // One reason, then every rule it holds for.
          ...[...new Set(none.map(reasonOf))].map((reason) =>
            h(
              View,
              { key: reason, style: styles.row, wrap: false },
              h(
                View,
                { style: styles.rowMain },
                h(Text, { style: styles.rowTitle }, reason),
                h(
                  Text,
                  { style: styles.rowText },
                  none
                    .filter((v) => reasonOf(v) === reason)
                    .map((v) => v.title)
                    .join("; "),
                ),
              ),
            ),
          ),
        ]
      : []),
  ];

  const detail = (id: string, kicker: string) => {
    const list = items(by(id)?.blocks);
    if (!list.length)
      return [
        title(titleOf(id), kicker),
        h(Text, { key: `${id}-none`, style: styles.rowText }, "Nothing to list here."),
      ];
    return [
      title(titleOf(id), kicker),
      ...list.map((b, i) =>
        h(
          View,
          { key: `${id}${i}`, style: styles.row, wrap: false },
          h(
            View,
            { style: styles.rowMain },
            h(Text, { style: styles.rowTitle }, b.heading),
            ...b.lines.map((l, j) => h(Text, { key: j, style: styles.rowText }, l)),
            b.sources?.length ? sources(b.sources) : null,
          ),
        ),
      ),
    ];
  };

  const kind = <T extends Block["type"]>(id: string, type: T) =>
    (by(id)?.blocks ?? []).filter((b): b is Extract<Block, { type: T }> => b.type === type);
  const lines = (label: string, list: readonly GuideLine[], numbered = false) => [
    h(Text, { key: `${label}k`, style: [styles.rowTitle, { marginTop: 6 }] }, label),
    ...list.map((l, i) =>
      h(
        Text,
        { key: `${label}${i}`, style: styles.rowText },
        `${numbered ? `${i + 1}. ` : "• "}${l.text} [${cite(l.source)}]`,
      ),
    ),
  ];
  const guide = (g: Guide, i: number) =>
    h(
      View,
      { key: `g${i}`, style: styles.row },
      h(
        View,
        { style: styles.rowMain },
        h(Text, { style: styles.rowTitle, minPresenceAhead: 60 }, g.title),
        h(Text, { style: styles.rowText }, `Who: ${g.owner} · ${g.sizeLabel}`),
        ...lines("Steps", g.steps, true),
        ...lines("What to prepare", g.prepare),
        ...(g.askVendor.length
          ? lines("What to ask your vendor", g.askVendor)
          : [
              h(
                Text,
                { key: "nv", style: [styles.rowTitle, { marginTop: 6 }] },
                "What to ask your vendor",
              ),
              h(Text, { key: "nvt", style: styles.rowText }, g.noVendorAsk ?? ""),
            ]),
        g.templates.length
          ? h(
              Text,
              { style: [styles.rowText, { marginTop: 6 }] },
              `Templates: ${g.templates.map((t) => t.title).join("; ")} (the texts follow under “${titleOf("templates")}”)`,
            )
          : null,
      ),
    );
  const template = (t: Template, i: number) =>
    h(
      View,
      { key: `t${i}`, style: { marginBottom: 12 } },
      h(Text, { style: styles.rowTitle, minPresenceAhead: 60 }, t.title),
      h(Text, { style: styles.rowText }, t.use),
      h(
        View,
        { style: [styles.copy, { marginTop: 4 }] },
        h(Text, { style: styles.letter }, t.text),
      ),
      sources(t.sources),
    );
  const checklist = (c: Checklist, i: number) =>
    h(
      View,
      { key: `c${i}`, style: { marginBottom: 10 } },
      h(Text, { style: styles.rowTitle, minPresenceAhead: 60 }, c.title),
      h(Text, { style: styles.rowText }, c.intro),
      ...c.items.map((it) =>
        h(
          View,
          { key: it.id, style: styles.row, wrap: false },
          h(
            View,
            { style: styles.rowMain },
            h(Text, { style: styles.line }, `${it.text} [${cite(it.source)}]`),
            h(
              Text,
              { style: [styles.rowText, { fontWeight: 600, color: INK }] },
              it.answer
                ? `Your answer: ${ANSWER_LABEL[it.answer]} (${ANSWER_MEANING[it.answer]})`
                : "Not answered",
            ),
          ),
        ),
      ),
    );
  const orNothing = (id: string, kicker: string, nodes: ReactNode[]) => [
    title(titleOf(id), kicker),
    ...(nodes.length
      ? nodes
      : [h(Text, { key: `${id}-none`, style: styles.rowText }, "Nothing to list here.")]),
  ];
  const guidePages = [
    ...orNothing("guidance", "HOW TO DO EACH STEP", [
      ...texts(by("guidance")?.blocks)
        .filter((t) => t !== "Nothing to list here.")
        .map((t, i) => h(Text, { key: `gn${i}`, style: [styles.rowText, { marginBottom: 6 }] }, t)),
      ...kind("guidance", "guide").map(guide),
    ]),
    ...orNothing("templates", "DRAFTS TO COPY AND FILL IN", [
      ...texts(by("templates")?.blocks)
        .filter((t) => t !== "Nothing to list here.")
        .map((t, i) => h(Text, { key: `tn${i}`, style: [styles.rowText, { marginBottom: 6 }] }, t)),
      ...kind("templates", "template").map(template),
    ]),
    ...orNothing("checklist", "WHAT YOUR VENDOR CAN SHOW YOU", [
      ...texts(by("checklist")?.blocks)
        .filter((t) => t !== "Nothing to list here.")
        .map((t, i) => h(Text, { key: `cn${i}`, style: [styles.rowText, { marginBottom: 6 }] }, t)),
      ...kind("checklist", "checklist").map(checklist),
    ]),
  ];

  const vendor = by("vendor")?.blocks.find((b) => b.type === "copy");
  const steps = items(by("reasoning")?.blocks);
  const smallprint = texts(by("smallprint")?.blocks);
  const rest = [
    ...detail("penalties", "THE CEILINGS IN THE LAW").flatMap((node, i) =>
      i === 0
        ? [
            node,
            ...texts(by("penalties")?.blocks).map((para, i) =>
              h(
                Text,
                { key: `penalties-note${i}`, style: [styles.rowText, { marginBottom: 6 }] },
                para,
              ),
            ),
          ]
        : [node],
    ),
    ...detail("missing", "WHAT WE COULD NOT SETTLE"),
    ...(vendor && vendor.type === "copy"
      ? [
          title(titleOf("vendor"), "SEND THIS TO YOUR VENDOR"),
          h(
            View,
            { key: "v", style: styles.copy, wrap: false },
            ...vendor.text
              .split("\n\n")
              .map((para, i) =>
                h(Text, { key: i, style: [styles.letter, i === 0 ? {} : { marginTop: 8 }] }, para),
              ),
          ),
        ]
      : [
          title(titleOf("vendor"), "SEND THIS TO YOUR VENDOR"),
          h(Text, { key: "v-none", style: styles.rowText }, "Nothing to list here."),
        ]),
    ...(steps.length
      ? [
          title(titleOf("reasoning"), "THE STEPS WE TOOK"),
          ...texts(by("reasoning")?.blocks).map((t, i) =>
            h(Text, { key: `rn${i}`, style: styles.rowText }, t),
          ),
          ...steps.map((b, i) =>
            h(
              View,
              { key: `s${i}`, style: styles.section },
              h(Text, { style: styles.rowTitle, minPresenceAhead: 40 }, b.heading),
              ...b.lines.map(step),
            ),
          ),
        ]
      : [
          title(titleOf("reasoning"), "THE STEPS WE TOOK"),
          h(Text, { key: "r-none", style: styles.rowText }, "Nothing to list here."),
        ]),
    title(titleOf("smallprint")),
    ...smallprint
      .filter((t) => !review || !t.startsWith("Talk to")) // the note below says it
      .map((t, i) => h(Text, { key: `sp${i}`, style: [styles.line, { marginBottom: 4 }] }, t)),
  ];

  const pages = h(
    Page,
    { size: "A4", style: styles.page },
    ...summary,
    ...verdictPage,
    ...guidePages,
    ...rest,
    footer(true),
  );
  return renderToBuffer(
    h(Document, { title: `AI Act report: ${tool}`, language: "en" }, cover, pages),
  );
}
