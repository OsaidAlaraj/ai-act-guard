import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// F-10: "compliance" sits beside the banned words, so no product text uses it. The domain is
// every source file that can print, read from disk; the one stored level id is not text.
const ROOTS = ["apps/web/src", "packages/engine/src"];
const files = ROOTS.flatMap((root) =>
  readdirSync(root, { recursive: true, encoding: "utf8" })
    // The knowledge base quotes the law word for word, so it is not ours to reword.
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.|^knowledge/.test(name))
    .map((name) => join(root, name)),
);

describe("product wording", () => {
  it("reads the sources", () => expect(files.length).toBeGreaterThan(100));

  it("never says compliance", () => {
    const found = files.flatMap((file) =>
      readFileSync(file, "utf8")
        .split("\n")
        .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
        .filter((line) => /compliance(?!-expert)/i.test(line))
        .map((line) => `${file}: ${line.trim()}`),
    );
    expect(found).toEqual([]);
  });
});
