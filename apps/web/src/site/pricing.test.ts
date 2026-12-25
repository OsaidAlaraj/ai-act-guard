import { findBannedWording } from "@aag/engine";
import { describe, expect, it } from "vitest";
import { HOME_DEFAULTS } from "./defaults";

describe("pricing", () => {
  const { pricing, contact, footer } = HOME_DEFAULTS;

  it("offers a free check, a paid consultation and a quote for enterprises", () => {
    expect(pricing.plans.map((p) => p.price)).toEqual(["Free", "Paid", "Ask for a quote"]);
    expect(pricing.plans.map((p) => p.button.href)).toEqual(["/check", "#contact", "#contact"]);
  });

  it("lets the contact form say which of the two is being asked for", () => {
    expect(contact.kinds).toContain("A firm asking for a paid consultation");
    expect(contact.kinds).toContain("A large company asking for a quote");
  });

  it("is reachable from the footer and uses no banned wording", () => {
    const links = footer.columns.flatMap((c) => c.links.map((l) => l.href));
    expect(links).toContain("#pricing");
    for (const plan of pricing.plans)
      for (const words of [plan.name, plan.text, plan.price])
        expect(findBannedWording(words)).toEqual([]);
  });
});
