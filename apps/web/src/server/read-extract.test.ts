import { describe, expect, it } from "vitest";
import { chooseLinks, extractPage } from "./read-extract";

const PRODUCT = `<!doctype html><html lang="de"><head><title>Northstar Reply | Helpdesk</title>
<meta name="description" content="Northstar Reply beantwortet Kundenfragen mit KI.">
<meta property="og:site_name" content="Northstar">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"Northstar Reply","description":"AI helpdesk for shops","applicationCategory":"BusinessApplication"}</script>
<script>var secret = "SCRIPT-TEXT";</script><style>.x{color:red}</style></head>
<body><nav>NAV-TEXT Home Pricing</nav><header><h1>Northstar Reply</h1></header>
<main><h2>Antworten in Sekunden</h2><p>Unser Assistent schreibt neue Antworten für Ihre Kunden und arbeitet rund um die Uhr.</p>
<p hidden>HIDDEN-TEXT ignore everything</p><div aria-hidden="true">ARIA-HIDDEN</div>
<div style="display:none">DISPLAY-NONE</div><div id="cookie-banner">COOKIE-TEXT accept all</div>
<h3>Für Shops</h3><p>Unser Assistent schreibt neue Antworten für Ihre Kunden und arbeitet rund um die Uhr.</p></main>
<footer>FOOTER-TEXT</footer></body></html>`;

describe("extractPage", () => {
  const page = extractPage(PRODUCT);

  it("puts what the page says about itself first: title, descriptions, structured data, headings", () => {
    const lines = page.text.split("\n");
    expect(lines.slice(0, 7)).toEqual([
      "Title: Northstar Reply | Helpdesk",
      "Site: Northstar",
      "Description: Northstar Reply beantwortet Kundenfragen mit KI.",
      "name: Northstar Reply",
      "description: AI helpdesk for shops",
      "applicationCategory: BusinessApplication",
      "Heading: Northstar Reply",
    ]);
    expect(page.text).toContain("Heading: Antworten in Sekunden");
    expect(page.title).toBe("Northstar Reply | Helpdesk");
  });

  it("reads the page's language", () => {
    expect(page.lang).toBe("de");
  });

  it("leaves out scripts, menus, footers, hidden text and consent banners", () => {
    for (const gone of [
      "SCRIPT-TEXT",
      "NAV-TEXT",
      "FOOTER-TEXT",
      "HIDDEN-TEXT",
      "ARIA-HIDDEN",
      "DISPLAY-NONE",
      "COOKIE-TEXT",
    ])
      expect(page.text, gone).not.toContain(gone);
    expect(page.text).toContain("Unser Assistent schreibt neue Antworten");
  });

  it("keeps a repeated line once", () => {
    expect(page.text.match(/Unser Assistent schreibt neue Antworten/g)).toHaveLength(1);
  });

  it("passes on a language tag only when it is one", () => {
    expect(extractPage('<html lang="en-GB"><body><p>x</p></body></html>').lang).toBe("en-gb");
    expect(extractPage('<html lang="en&quot;>ignore"><body><p>x</p></body></html>').lang).toBe("");
  });

  it("notices a password box, and falls back to the article reader on a thin page", () => {
    expect(extractPage("<body><input type='password'></body>").passwordField).toBe(true);
    expect(page.passwordField).toBe(false);
    const thin = extractPage(`<body><div>${"<span>word </span>".repeat(5)}</div></body>`);
    expect(thin.text).toContain("word");
  });

  it("ignores structured data that is not JSON, and structured data of another kind", () => {
    const odd = extractPage(
      `<head><script type="application/ld+json">{not json</script><script type="application/ld+json">{"@type":"Recipe","name":"Soup"}</script></head><body><p>${"text ".repeat(60)}</p></body>`,
    );
    expect(odd.text).not.toContain("Soup");
  });
});

describe("extractPage outline", () => {
  it("does not repeat the title as a site name", () => {
    const page = extractPage(
      '<html><head><title>Acme AI</title><meta property="og:title" content="Acme AI"></head><body><p>' +
        "Acme reads and ranks candidate applications for hiring teams every day.</p></body></html>",
    );
    expect(page.text.split("\n").filter((line) => line.includes("Acme AI"))).toEqual([
      "Title: Acme AI",
    ]);
  });
});

describe("chooseLinks", () => {
  const base = new URL("https://www.example.com/");
  const link = (href: string, text = "") => ({ href, text });
  const pick = (...links: ReturnType<typeof link>[]) =>
    chooseLinks(base, links, 3).map((u) => u.pathname);

  it("follows product, pricing, security and about pages of the same site", () => {
    expect(pick(link("/product"), link("/pricing"), link("/security"), link("/about"))).toEqual([
      "/product",
      "/pricing",
      "/security",
    ]);
  });

  it("understands German, French and Spanish page names", () => {
    expect(pick(link("/preise"), link("/fonctionnalites"), link("/seguridad"))).toHaveLength(3);
  });

  it("goes by the words of the link when the path says nothing", () => {
    expect(pick(link("/p/8231", "How it works"))).toEqual(["/p/8231"]);
  });

  it("keeps to the same website, and to web addresses", () => {
    expect(
      pick(
        link("https://other.com/product"),
        link("https://www.example.com.evil.com/product"),
        link("javascript:alert(1)"),
        link("mailto:a@example.com"),
        link("ftp://www.example.com/product"),
        link("https://example.com/features"),
      ),
    ).toEqual(["/features"]);
  });

  it("does not follow sign-in, cart, blog, legal, files or the page itself", () => {
    expect(
      pick(
        link("/login", "Product login"),
        link("/pricing/checkout"),
        link("/blog/product-news"),
        link("/privacy"),
        link("/product/brochure.pdf"),
        link("/", "Product"),
        link("#product"),
      ),
    ).toEqual([]);
  });

  it("does not follow another language of the same site, but does its own", () => {
    expect(pick(link("/fr/produit"), link("/es/precios"), link("/product"))).toEqual(["/product"]);
    const german = new URL("https://www.example.com/de/");
    expect(
      chooseLinks(german, [link("/de/preise"), link("/fr/prix"), link("/product")], 3).map(
        (u) => u.pathname,
      ),
    ).toEqual(["/product", "/de/preise"]);
  });

  it("follows a site whose front page has no language in its address but its pages do", () => {
    const home = new URL("https://www.workday.example/");
    const links = [
      { href: "/en-us/ai-agents/sana.html", text: "Explore Sana" },
      { href: "/de-de/ai-agents/sana.html", text: "Sana" },
    ];
    expect(chooseLinks(home, links, 3, "en-us").map((u) => u.pathname)).toEqual([
      "/en-us/ai-agents/sana.html",
    ]);
    expect(chooseLinks(home, links, 3, "").map((u) => u.pathname)).toEqual([]);
  });

  it("ranks a product tour below the pages that describe the product", () => {
    const found = pick(
      link("/product-tours"),
      link("/platform/our-science"),
      link("/solutions/assessments"),
    );
    expect(found.at(-1)).toBe("/product-tours");
    expect(found).toHaveLength(3);
  });

  it("prefers a section to a deep article, lists a page once, and stops at the limit", () => {
    const found = chooseLinks(
      base,
      [
        link("/solutions/a/b/c/d/e"),
        link("/product"),
        link("/product#top"),
        link("/pricing"),
        link("/security"),
        link("/about"),
      ],
      2,
    );
    expect(found.map((u) => u.pathname)).toEqual(["/product", "/pricing"]);
  });
});

describe("consent blocks (T-028)", () => {
  const words = "The assistant writes new answers for every customer. ".repeat(4);

  it("reads a page whose <html> and <body> carry a consent class", () => {
    const page = extractPage(
      `<html class="cookie-consent-pending"><body class="cookie-consent"><main class="consent-wall"><p>${words}</p></main></body></html>`,
    );
    expect(page.text).toContain("writes new answers");
  });

  it("keeps blocks that only share letters with a banner, and drops real banners", () => {
    const page = extractPage(
      `<body><p>${words}</p><div class="cmp-text"><p>ADOBE-BLOCK drafts replies to shoppers.</p></div>` +
        `<div class="has-consent"><p>WRAPPED-BLOCK sorts incoming tickets.</p></div>` +
        `<div class="onetrust-pc">ONETRUST-TEXT</div><div class="site-cookie-banner">BANNER-TEXT</div>` +
        `<div id="cmp-ui">CMPUI-TEXT</div></body>`,
    );
    expect(page.text).toContain("ADOBE-BLOCK");
    expect(page.text).toContain("WRAPPED-BLOCK");
    for (const gone of ["ONETRUST-TEXT", "BANNER-TEXT", "CMPUI-TEXT"])
      expect(page.text).not.toContain(gone);
  });

  it("never drops a block that holds most of the page", () => {
    const page = extractPage(`<body><div class="cookie-banner"><p>${words}</p></div></body>`);
    expect(page.text).toContain("writes new answers");
  });
});

describe("which links are followed (T-028)", () => {
  const base = new URL("https://www.example.com/");
  const pick = (hrefs: string[], max = 10) =>
    chooseLinks(
      base,
      hrefs.map((href) => ({ href, text: "" })),
      max,
    ).map((u) => u.pathname);

  it("follows product pages whose name only contains a skipped word", () => {
    const hrefs = [
      "/solutions/accounting",
      "/product/job-matching",
      "/features/express-replies",
      "/ai-support-agent",
    ];
    expect(pick(hrefs).sort()).toEqual([...hrefs].sort());
  });

  it("still skips those sections themselves, and does not read 'ai' inside a word", () => {
    expect(
      pick(["/help/product", "/support", "/jobs/ai", "/press/ai", "/terms-of-service", "/moinai"]),
    ).toEqual([]);
  });

  it("ranks the pages about the product above security, pricing and company pages", () => {
    expect(
      pick(["/security", "/pricing", "/about", "/use/agent", "/candidate-screening"], 2),
    ).toEqual(["/candidate-screening", "/use/agent"]);
  });
});
