import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { HOME_DEFAULTS } from "./defaults";
import { jsonForScript, llmsText, siteUrl, structuredData } from "./seo";

describe("what agents read", () => {
  it("lists every FAQ question the page shows, derived from the document", () => {
    const data = structuredData(HOME_DEFAULTS, "https://keel.example");
    const faq = data["@graph"][1];
    expect(faq.mainEntity.map((q) => q.name)).toEqual(
      HOME_DEFAULTS.faq.items.map((i) => i.question),
    );
    const text = llmsText(HOME_DEFAULTS);
    for (const item of HOME_DEFAULTS.faq.items) expect(text).toContain(item.question);
  });

  it("carries the brand and the main call to action", () => {
    const data = structuredData(HOME_DEFAULTS, "https://keel.example");
    const app = data["@graph"][0];
    expect(app?.name).toBe(HOME_DEFAULTS.brand.name);
    expect(app?.potentialAction?.target).toBe("https://keel.example/check");
    expect(llmsText(HOME_DEFAULTS)).toMatch(/^# Brightline\n/);
  });

  it("leaves a full address the admin typed as it is", () => {
    const doc = {
      ...HOME_DEFAULTS,
      hero: {
        ...HOME_DEFAULTS.hero,
        primary: { ...HOME_DEFAULTS.hero.primary, href: "https://other.example/start" },
      },
    };
    const app = structuredData(doc, "https://keel.example")["@graph"][0];
    expect(app.potentialAction.target).toBe("https://other.example/start");
    expect(llmsText(doc, "https://keel.example")).toContain("](https://other.example/start)");
  });

  it("never uses banned wording, in the summary or the structured data", () => {
    expect(findBannedWording(llmsText(HOME_DEFAULTS, "https://keel.example"))).toEqual([]);
    expect(findBannedWording(JSON.stringify(structuredData(HOME_DEFAULTS)))).toEqual([]);
  });

  it("cannot be broken out of its script tag by a saved word", () => {
    const hostile = {
      ...HOME_DEFAULTS,
      faq: { ...HOME_DEFAULTS.faq, items: [{ question: "</script><b>", answer: "x" }] },
    };
    expect(jsonForScript(structuredData(hostile))).not.toContain("</script>");
  });

  it("reads the site address from the host, and leaves links relative without one", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "keel.example" })).toBe("https://keel.example");
    expect(siteUrl({ NEXT_PUBLIC_SITE_URL: "https://keel.example/" })).toBe("https://keel.example");
    expect(siteUrl({})).toBeUndefined();
    expect(llmsText(HOME_DEFAULTS)).toContain("(/check)");
  });
});
