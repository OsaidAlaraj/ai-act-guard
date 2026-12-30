import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sources = readdirSync(__dirname, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".tsx") && !file.includes(".test."),
);

describe("the skip link", () => {
  it("has its target on every page: each <main> in the source is #main", () => {
    const mains = sources.flatMap((file) =>
      [...readFileSync(join(__dirname, file), "utf8").matchAll(/<main\b[^>]*>/g)].map(
        (found) => `${file}: ${found[0].replace(/\s+/g, " ")}`,
      ),
    );
    expect(mains.length).toBeGreaterThan(3);
    expect(mains.filter((main) => !main.includes('id="main"'))).toEqual([]);
  });
});
