// The design table (docs/screen-coverage.md) has one row for every screen the app can show. The
// list of screens comes from the app folder itself, so a new page fails here until it has a row,
// and a page row must name an e2e spec that really exists and really drives that address.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const APP = fileURLToPath(new URL("./app/", import.meta.url));
const E2E = fileURLToPath(new URL("../../../e2e/", import.meta.url));
const TABLE = fileURLToPath(new URL("../../../docs/screen-coverage.md", import.meta.url));
/** The file names Next.js turns into something a visitor sees. */
const SCREEN =
  /(^|\/)(page|not-found|global-not-found|error|global-error|loading)\.(tsx|jsx|ts|js)$/;
const RESULT = /^(polished|checked, nothing to fix|not done: .+)$/;
const NO_E2E = /^none: .+$/;

const screens = readdirSync(APP, { recursive: true, encoding: "utf8" })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => SCREEN.test(path))
  .sort();
const specs = readdirSync(E2E).filter((name) => name.endsWith(".spec.ts"));

/** The address a page file serves: route groups vanish, and a dynamic part stops the address. */
export function routeOf(file: string): string {
  const parts = file
    .replace(/(^|\/)page\.\w+$/, "")
    .split("/")
    .filter((part) => part && !/^\(.*\)$/.test(part));
  const fixed = parts.slice(
    0,
    parts.findIndex((part) => part.startsWith("[")) === -1
      ? parts.length
      : parts.findIndex((part) => part.startsWith("[")),
  );
  return `/${fixed.join("/")}`;
}

/** The text of a spec, with escaped slashes in regular expressions written plainly. */
const text = (spec: string) => readFileSync(`${E2E}${spec}`, "utf8").replaceAll("\\/", "/");
/** A dynamic page is reached through a longer address, so for it "/route/" followed by more counts. */
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, (c) => "\\" + c);
const mentions = (spec: string, route: string, dynamic = false) =>
  route === "/"
    ? /goto\(["'`]\/["'`]/.test(text(spec))
    : new RegExp(`${escape(route)}(?![\\w${dynamic ? "" : "/"}-])`).test(text(spec));

// The first table is the screens; the sections after it are about other things.
const rows = readFileSync(TABLE, "utf8")
  .split("\n## ")[0]!
  .split("\n")
  .filter((line) => line.startsWith("| `"))
  .map((line) => line.split("|").map((cell) => cell.trim()))
  .map(([, file = "", result = "", widths = "", states = "", e2e = ""]) => ({
    file: file.replaceAll("`", ""),
    result,
    widths,
    states,
    e2e,
  }));

describe("screen coverage table", () => {
  it("finds the screens", () => {
    expect(screens).toContain("page.tsx");
    expect(screens).toContain("not-found.tsx");
    expect(specs.length).toBeGreaterThan(5);
  });

  it("has exactly one row for every screen file, and none for a file that is gone", () => {
    expect(rows.map((row) => row.file).sort()).toEqual(screens);
  });

  it("says for every row what was done, at which widths and in which states", () => {
    const vague = rows.filter((row) => !RESULT.test(row.result) || !row.widths || !row.states);
    expect(vague).toEqual([]);
  });

  it("names, for every page, e2e specs that exist and drive its address", () => {
    const pages = rows.filter((row) => /(^|\/)page\.\w+$/.test(row.file));
    expect(pages.length).toBe(screens.filter((file) => /(^|\/)page\.\w+$/.test(file)).length);
    const wrong = pages.flatMap((row) => {
      const named = row.e2e.split(",").map((name) => name.trim().replaceAll("`", ""));
      const route = routeOf(row.file);
      if (!named.every((name) => specs.includes(name)))
        return [`${row.file}: names a spec that is not in e2e/`];
      if (!named.some((name) => mentions(name, route, row.file.includes("["))))
        return [`${row.file}: no named spec drives ${route}`];
      return [];
    });
    expect(wrong).toEqual([]);
  });

  it("lets only a file that is not a page go without a spec, and says why", () => {
    const others = rows.filter((row) => !/(^|\/)page\.\w+$/.test(row.file));
    const bad = others.filter((row) => {
      if (NO_E2E.test(row.e2e)) return false;
      return !row.e2e.split(",").every((name) => specs.includes(name.trim().replaceAll("`", "")));
    });
    expect(bad).toEqual([]);
  });

  // The check itself must be able to fail: a page naming a spec that never visits it is caught.
  it("catches a spec that does not drive the address", () => {
    expect(mentions("flow.spec.ts", "/expert/website")).toBe(false);
    expect(mentions("expert.spec.ts", "/expert/website")).toBe(true);
    expect(routeOf("expert/(console)/help/[id]/page.tsx")).toBe("/expert/help");
    expect(routeOf("page.tsx")).toBe("/");
  });
});
