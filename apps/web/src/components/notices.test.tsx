import { findBannedWording } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import sitemap from "../app/sitemap";
import { HOME_DEFAULTS, PAGE_KEYS, PAGES } from "../site/defaults";
import { llmsText } from "../site/seo";
import { Entry } from "./Entry";
import { Sheet } from "./Question";
import { ExpertAsk } from "./ResultProgress";

const nothing = () => undefined;

describe("notices", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("says under every question that this is not legal advice", () => {
    const markup = renderToStaticMarkup(
      <Sheet title="A question?" ready onSubmit={nothing} onBack={nothing}>
        <span />
      </Sheet>,
    );
    expect(markup).toContain("Not legal advice.");
  });

  it("tells the customer how their details are used before they start", () => {
    const markup = renderToStaticMarkup(
      <Entry
        onStart={nothing}
        initial={{ tool: "", company: "", link: "", description: "", file: undefined }}
        returned={false}
        ready
      />,
    );
    expect(markup).toContain("How your details are used");
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain('href="/terms"');
  });

  it("says before the customer asks that talking to an expert is paid", () => {
    const result = { review: { level: "automatic", fired: [] } } as never;
    const markup = renderToStaticMarkup(
      <ExpertAsk
        result={result}
        sent="idle"
        onSend={nothing}
        onAskExpert={() => Promise.resolve(true)}
      />,
    );
    expect(markup).toContain("Talking to an expert or a lawyer is paid.");
  });

  it("asks before a flagged result goes to an expert", () => {
    const result = { review: { level: "lawyer", fired: [] } } as never;
    const markup = renderToStaticMarkup(
      <ExpertAsk
        result={result}
        sent="idle"
        onSend={nothing}
        onAskExpert={() => Promise.resolve(true)}
      />,
    );
    expect(markup).toContain("Nothing has been sent to an expert.");
    expect(markup).toContain("Send it to be checked");
  });

  it("lists every editable page where visitors and search engines look", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://site.example.test");
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    const links = HOME_DEFAULTS.footer.columns.flatMap((c) => c.links.map((l) => l.href));
    expect(PAGE_KEYS).toContain("terms");
    for (const key of PAGE_KEYS.filter((k) => k !== "home")) {
      expect(urls).toContain(`/${key}`);
      expect(links).toContain(`/${key}`);
      expect(llmsText(HOME_DEFAULTS)).toContain(`/${key})`);
    }
  });

  it("uses no banned wording on any page", () => {
    for (const text of JSON.stringify(PAGES).split('"'))
      expect(findBannedWording(text)).toEqual(findBannedWording(""));
  });
});
