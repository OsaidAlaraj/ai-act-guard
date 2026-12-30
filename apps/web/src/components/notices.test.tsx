import { findBannedWording } from "@aag/engine";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import sitemap from "../app/sitemap";
import { HOME_DEFAULTS, PAGE_KEYS, PAGES } from "../site/defaults";
import { llmsText } from "../site/seo";
import { Check, Entry } from "./CheckFlow";
import { Person } from "./ResultScreen";

const nothing = () => undefined;

describe("notices", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("says on every screen of the check that this is not legal advice", () => {
    expect(renderToStaticMarkup(<Check />)).toContain("not legal advice.");
  });

  it("tells the customer how their details are used before they start", () => {
    const markup = renderToStaticMarkup(
      <Entry
        flow={{ tool: "", company: "", link: "", description: "", answers: {}, order: [] } as never}
        file={undefined}
        onStart={nothing}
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
      <Person
        result={result}
        sent="idle"
        asked={undefined}
        onSend={nothing}
        onAsk={() => Promise.resolve(true)}
      />,
    );
    expect(markup).toContain("Paid. You get the price first.");
  });

  it("asks before a flagged result goes to an expert", () => {
    const result = { review: { level: "lawyer", fired: [] } } as never;
    const markup = renderToStaticMarkup(
      <Person
        result={result}
        sent="idle"
        asked={undefined}
        onSend={nothing}
        onAsk={() => Promise.resolve(true)}
      />,
    );
    expect(markup).toContain("An expert reads your case. Nobody contacts you.");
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
