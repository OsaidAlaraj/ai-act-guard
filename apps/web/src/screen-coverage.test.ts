// The polish table (docs/screen-coverage.md) has one row for every screen the app can show. The
// list of screens comes from the app folder itself, so a new page fails here until it has a row.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP = fileURLToPath(new URL("./app/", import.meta.url));
const TABLE = fileURLToPath(new URL("../../../docs/screen-coverage.md", import.meta.url));
/** The file names Next.js turns into something a visitor sees. */
const SCREEN =
  /(^|\/)(page|not-found|global-not-found|error|global-error|loading)\.(tsx|jsx|ts|js)$/;
const RESULT = /^(polished|checked, nothing to fix|not done: .+)$/;

const screens = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => SCREEN.test(path))
  .sort();

// The first table is the screens; the sections after it are about other things.
const rows = readFileSync(TABLE, "utf8")
  .split("\n## ")[0]!
  .split("\n")
  .filter((line) => line.startsWith("| `"))
  .map((line) => line.split("|").map((cell) => cell.trim()))
  .map(([, file = "", result = "", widths = "", states = ""]) => ({
    file: file.replaceAll("`", ""),
    result,
    widths,
    states,
  }));

describe("screen coverage table", () => {
  it("finds the screens", () => {
    expect(screens).toContain("page.tsx");
    expect(screens).toContain("not-found.tsx");
  });

  it("has exactly one row for every screen file, and none for a file that is gone", () => {
    expect(rows.map((row) => row.file).sort()).toEqual(screens);
  });

  it("says for every row what was done, at which widths and in which states", () => {
    const vague = rows.filter((row) => !RESULT.test(row.result) || !row.widths || !row.states);
    expect(vague).toEqual([]);
  });
});
