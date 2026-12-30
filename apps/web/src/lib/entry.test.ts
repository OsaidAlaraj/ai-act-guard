import { describe, expect, it } from "vitest";
import { entryProblems } from "./entry";

const good = { link: "https://example.com/tool", tool: "Screener", company: "Northstar" };

describe("entryProblems", () => {
  it("names every field that is wrong, the first on screen first", () => {
    expect(Object.keys(entryProblems({ link: "not a url", tool: " ", company: "" }))).toEqual([
      "link",
      "tool",
      "company",
    ]);
  });

  it("takes a link with or without its scheme, and none at all", () => {
    for (const link of ["", "example.com", good.link, "  http://shop.example.test/a?b=1 "]) {
      expect(entryProblems({ ...good, link }), link).toEqual({});
    }
    for (const link of ["not a url", "https://", "ftp://example.com/x", "screener"]) {
      expect(Object.keys(entryProblems({ ...good, link })), link).toEqual(["link"]);
    }
  });
});
