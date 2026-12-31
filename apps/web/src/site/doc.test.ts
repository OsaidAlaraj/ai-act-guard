import { describe, expect, it } from "vitest";
import { checkDoc, imagesIn, overlay } from "./doc";
import { HOME_DEFAULTS, PAGES, PRIVACY_DEFAULTS } from "./defaults";

const clone = <T>(v: T): T => structuredClone(v);

describe("checkDoc", () => {
  it("accepts the shipped pages as they are", () => {
    expect(checkDoc(HOME_DEFAULTS, HOME_DEFAULTS).problem).toBeUndefined();
    expect(checkDoc(PRIVACY_DEFAULTS, PRIVACY_DEFAULTS).problem).toBeUndefined();
  });

  it("lets the admin change words, add a list item, and remove one", () => {
    const doc = clone(HOME_DEFAULTS);
    doc.hero.title = "A new headline";
    doc.faq.items.push({ question: "New?", answer: "Yes." });
    doc.how.steps.pop();
    const checked = checkDoc(HOME_DEFAULTS, doc);
    expect(checked.doc?.hero.title).toBe("A new headline");
    expect(checked.doc?.faq.items).toHaveLength(HOME_DEFAULTS.faq.items.length + 1);
    expect(checked.doc?.how.steps).toHaveLength(2);
  });

  it("refuses wording the product never uses, naming where", () => {
    const doc = clone(HOME_DEFAULTS);
    doc.hero.text = "Your tool will be certified and compliant.";
    const checked = checkDoc(HOME_DEFAULTS, doc);
    expect(checked.problem).toContain("hero › text");
    expect(checked.problem).toMatch(/certified|compliant/);
  });

  it("refuses a link that could run a script, and a picture that was not uploaded", () => {
    const link = clone(HOME_DEFAULTS);
    link.hero.primary.href = "javascript:alert(1)";
    expect(checkDoc(HOME_DEFAULTS, link).problem).toContain("a link must start with");
    const picture = clone(HOME_DEFAULTS);
    picture.hero.image = "https://elsewhere.example/x.png";
    expect(checkDoc(HOME_DEFAULTS, picture).problem).toContain("not an uploaded picture");
    const fine = clone(HOME_DEFAULTS);
    fine.hero.image = "/media/0123456789abcdef";
    fine.hero.primary.href = "https://example.test/x";
    expect(checkDoc(HOME_DEFAULTS, fine).problem).toBeUndefined();
  });

  it("refuses a page whose shape was changed, and one that is too big", () => {
    const missing = clone(HOME_DEFAULTS) as Record<string, unknown>;
    delete missing.hero;
    expect(checkDoc(HOME_DEFAULTS, missing).problem).toContain("hero");
    const wrong = clone(HOME_DEFAULTS) as unknown as { hero: { title: unknown } };
    wrong.hero.title = 7;
    expect(checkDoc(HOME_DEFAULTS, wrong).problem).toContain("must be text");
    const big = clone(HOME_DEFAULTS);
    big.faq.items = Array.from({ length: 41 }, () => big.faq.items[0]!);
    expect(checkDoc(HOME_DEFAULTS, big).problem).toContain("too many items");
  });
});

describe("overlay", () => {
  it("lays saved words over the shipped page and falls back for what is missing or wrong", () => {
    const saved = { hero: { title: "Mine", note: 3 }, faq: { items: [{ question: "Q" }] } };
    const shown = overlay(HOME_DEFAULTS, saved);
    expect(shown.hero.title).toBe("Mine");
    expect(shown.hero.note).toBe(HOME_DEFAULTS.hero.note);
    expect(shown.faq.items).toHaveLength(1);
    expect(shown.faq.items[0]).toEqual({
      question: "Q",
      answer: HOME_DEFAULTS.faq.items[0]!.answer,
    });
    expect(overlay(HOME_DEFAULTS, undefined)).toEqual(HOME_DEFAULTS);
  });
});

describe("imagesIn", () => {
  it("finds every uploaded picture, wherever it sits", () => {
    const doc = clone(HOME_DEFAULTS);
    doc.brand.logo = "/media/aaaaaaaaaaaaaaaa";
    doc.customers.groups[1]!.image = "/media/bbbbbbbbbbbbbbbb";
    expect(imagesIn(doc).sort()).toEqual(["aaaaaaaaaaaaaaaa", "bbbbbbbbbbbbbbbb"]);
  });
});

describe("the shipped pages", () => {
  it("use no wording the product never uses (derived from every page, not a list)", () => {
    for (const [page, doc] of Object.entries(PAGES)) {
      expect(checkDoc(doc, doc).problem, page).toBeUndefined();
    }
  });
});

describe("text sizes", () => {
  it("keeps the three names, turns anything else into Normal, and maps a name to a fixed class", async () => {
    const { sizeClass } = await import("./text-size");
    const doc = clone(HOME_DEFAULTS) as unknown as { sizes: Record<string, unknown> };
    doc.sizes["gets.title"] = "large";
    doc.sizes["faq.title"] = "small";
    doc.sizes["hero.title"] = "huge; background:red";
    doc.sizes["contact.text"] = 5;
    const sizes = checkDoc(HOME_DEFAULTS, doc).doc!.sizes as Record<string, string>;
    expect([
      sizes["gets.title"],
      sizes["faq.title"],
      sizes["hero.title"],
      sizes["contact.text"],
    ]).toEqual(["large", "small", "normal", "normal"]);
    // A page saved before sizes existed has none: all Normal, and nothing is refused.
    const old = clone(HOME_DEFAULTS) as Record<string, unknown>;
    delete old.sizes;
    expect(Object.values(checkDoc(HOME_DEFAULTS, old).doc!.sizes)).toSatisfy((v: string[]) =>
      v.every((x) => x === "normal"),
    );
    // The class comes from a fixed table: Normal has none (the page is as it was), a stray value too.
    expect([sizeClass(sizes, "gets.title"), sizeClass(sizes, "faq.title")]).toEqual([
      "t-large",
      "t-small",
    ]);
    expect([
      sizeClass(sizes, "hero.title"),
      sizeClass({ x: "t-large" }, "x"),
      sizeClass(undefined, "a"),
    ]).toEqual([undefined, undefined, undefined]);
  });
});
