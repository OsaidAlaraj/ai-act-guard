// F-29 and F-14: who runs the service and what it costs are the owner's to fill in the website
// editor, so the public pages show what is saved there and claim nothing until then.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { homeSite } from "../server/home-site";
import { HOME_DEFAULTS, PRIVACY_DEFAULTS } from "./defaults";
import { checkDoc, overlay } from "./doc";
import { Home } from "./Home";
import { ReadingPage } from "./ReadingPage";

const filled = {
  name: "Example Test Ltd",
  address: "1 Invented Street",
  contact: "a@example.test",
};
const page = (company: typeof PRIVACY_DEFAULTS.company) =>
  renderToStaticMarkup(
    <ReadingPage
      doc={PRIVACY_DEFAULTS}
      company={company}
      frame={HOME_DEFAULTS}
      other={{ href: "/terms", label: "Read the terms of use" }}
    />,
  );

describe("the company behind the service", () => {
  it("is shown from the saved page, each part that was filled", () => {
    const saved = { ...PRIVACY_DEFAULTS, company: filled };
    expect(checkDoc(PRIVACY_DEFAULTS, saved).problem).toBeUndefined();
    const markup = page(overlay(PRIVACY_DEFAULTS, saved).company);
    for (const part of Object.values(filled)) expect(markup).toContain(part);
  });

  it("is not claimed before it is filled", () => {
    expect(Object.values(PRIVACY_DEFAULTS.company)).toEqual(["", "", ""]);
    expect(page(PRIVACY_DEFAULTS.company)).not.toContain("Run by");
  });

  it("leaves a page saved before the fields existed readable", () => {
    const { company: _new, ...before } = PRIVACY_DEFAULTS;
    expect(overlay(PRIVACY_DEFAULTS, before).company).toEqual(PRIVACY_DEFAULTS.company);
  });

  it("is held to the wording rule like every other word", () => {
    const saved = { ...PRIVACY_DEFAULTS, company: { ...filled, name: "Certified Ltd" } };
    expect(checkDoc(PRIVACY_DEFAULTS, saved).problem).toMatch(/^company › name: /);
  });
});

describe("the price", () => {
  it("on the front page is the one saved in the editor", () => {
    const plans = HOME_DEFAULTS.pricing.plans.map((plan) =>
      plan.price === "Paid" ? { ...plan, price: "From 111 (test)" } : plan,
    );
    const saved = { ...HOME_DEFAULTS, pricing: { ...HOME_DEFAULTS.pricing, plans } };
    const doc = overlay(HOME_DEFAULTS, saved);
    expect(renderToStaticMarkup(<Home doc={doc} site={homeSite()} />)).toContain("From 111 (test)");
  });
});
