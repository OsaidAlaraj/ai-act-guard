import { describe, expect, it } from "vitest";
import { HOME_DEFAULTS, TERMS_DEFAULTS } from "../site/defaults";
import { PRODUCT_NAME, PRODUCT_SLUG } from "./brand";
import { exportName } from "./file-name";

describe("the product name has one source", () => {
  it("is the name the site, the terms and the export file names carry", () => {
    expect(HOME_DEFAULTS.brand.name).toBe(PRODUCT_NAME);
    expect(TERMS_DEFAULTS.intro).toContain(PRODUCT_NAME);
    expect(exportName("Tool", "report", "pdf")).toBe(`${PRODUCT_SLUG}-tool-report.pdf`);
    expect(PRODUCT_SLUG).toBe(PRODUCT_NAME.toLowerCase());
  });
  it("no longer says the old name in the defaults", () => {
    expect(JSON.stringify([HOME_DEFAULTS, TERMS_DEFAULTS])).not.toMatch(/Keel/);
  });
});
