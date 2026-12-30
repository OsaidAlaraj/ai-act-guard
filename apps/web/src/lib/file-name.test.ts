import { describe, expect, it } from "vitest";
import { exportName } from "./file-name";

describe("exportName", () => {
  it("names the product, the tool and what the file is", () => {
    expect(exportName("Order Helper", "report", "pdf")).toBe("brightline-order-helper-report.pdf");
    expect(exportName("Prüfer / v2!", "dates", "ics")).toBe("brightline-prufer-v2-dates.ics");
  });

  it("stays a safe, short file name whatever the tool is called", () => {
    for (const tool of ["", "  ", "../..", '"\r\n;', "漢字", "a".repeat(300)]) {
      expect(exportName(tool, "report", "pdf"), tool).toMatch(
        /^brightline-[a-z0-9-]{1,60}-report\.pdf$/,
      );
    }
  });
});
