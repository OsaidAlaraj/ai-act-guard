// What search engines and AI agents read about the front page: structured data and a plain-text
// summary. Both are built from the page document, so a word the admin changes changes here too.
import type { HomeDoc } from "./defaults";

/** The public address of the site, if the host tells us. Without it, links stay relative. */
export function siteUrl(env: Record<string, string | undefined> = process.env): string | undefined {
  const raw = env.NEXT_PUBLIC_SITE_URL ?? env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!raw) return undefined;
  const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
  return url.replace(/\/+$/, "");
}

const at = (base: string | undefined, path: string) =>
  base && !/^[a-z][a-z0-9+.-]*:/i.test(path) ? `${base}${path}` : path;

/** Schema.org data for the front page: the app, its features and its FAQ. */
export function structuredData(doc: HomeDoc, base?: string) {
  const app = {
    "@type": "WebApplication",
    name: doc.brand.name,
    description: doc.brand.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    inLanguage: "en",
    ...(base ? { url: base } : {}),
    areaServed: "European Union",
    audience: { "@type": "BusinessAudience", name: "Small and mid-sized EU firms" },
    featureList: doc.facts.items.map((item) => `${item.title}: ${item.text}`),
    potentialAction: {
      "@type": "UseAction",
      name: doc.hero.primary.label,
      target: at(base, doc.hero.primary.href),
    },
  };
  const faq = {
    "@type": "FAQPage",
    mainEntity: doc.faq.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return { "@context": "https://schema.org", "@graph": [app, faq] as [typeof app, typeof faq] };
}

/** JSON for a script tag: `<` is escaped so no saved word can close the tag. */
export const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");

/** llms.txt: a plain-text summary for AI agents (https://llmstxt.org). */
export function llmsText(doc: HomeDoc, base?: string): string {
  const lines = [
    `# ${doc.brand.name}`,
    "",
    `> ${doc.brand.tagline} ${doc.brand.positioning}`,
    "",
    "## What it does",
    ...doc.how.steps.map((step, i) => `${i + 1}. ${step.title}. ${step.text}`),
    "",
    "## What it checks",
    ...doc.facts.items.map((item) => `- ${item.title}: ${item.text}`),
    "",
    "## Pages",
    `- [Check your tool](${at(base, doc.hero.primary.href)}): the question flow, no account needed`,
    `- [Sample report](${at(base, doc.sample.button.href)}): a finished report on an invented company`,
    `- [Privacy and policy](${at(base, "/privacy")}): what we keep and why`,
    `- [Terms of use](${at(base, "/terms")}): what the service does and does not do`,
    "",
    "## Questions",
    ...doc.faq.items.map((item) => `- ${item.question} ${item.answer}`),
    "",
    "## Limits",
    "- Verdicts are only Applies, Doesn’t apply or Can’t tell yet. There is no score.",
    `- ${doc.footer.line}`,
    `- ${doc.footer.side}.`,
    "",
  ];
  return lines.join("\n");
}
