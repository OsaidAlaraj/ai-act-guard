// Every way the app can move has a "reduce motion" answer. CSS is covered by one rule in the root
// stylesheet (e2e/motion.spec.ts drives it); scripts that animate have to ask for themselves.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("./", import.meta.url));
const read = (path: string) => readFileSync(`${SRC}${path}`, "utf8");
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((path) => path.replaceAll("\\", "/"))
  .filter((path) => /\.(tsx|ts|jsx)$/.test(path) && !/\.test\./.test(path));

/** These ask for a frame only to scroll once the page is drawn; how it scrolls is CSS's choice. */
const SCROLL_ONLY = [
  "components/ResultScreen.tsx",
  "components/CheckFlow.tsx",
  // Asks for a frame only to add a class; the sliding marker is CSS, which the root rule stills.
  "brightline/ui.tsx",
];
/** These draw only when told to: the caller (brightline/glow.tsx) asks and passes "still". */
const TOLD = ["brightline/blades.ts"];

const SCRIPTED =
  /requestAnimationFrame|\.animate\(|startViewTransition|from "(motion|framer-motion|gsap)/;

describe("reduced motion", () => {
  it("the root stylesheet stills every CSS animation and transition", () => {
    expect(read("app/layout.tsx")).toContain('import "./bl-base.css"');
    expect(read("app/bl-base.css")).toMatch(
      /@media \(prefers-reduced-motion: reduce\) \{\s*\*,\s*\*::before,\s*\*::after \{\s*animation-duration: 0\.01ms !important;[^}]*transition-duration: 0\.01ms !important;/,
    );
  });

  it("every script that animates asks whether the visitor wants less motion", () => {
    const scripted = files.filter((path) => SCRIPTED.test(read(path)));
    expect(scripted.length).toBeGreaterThan(SCROLL_ONLY.length);
    expect(read("brightline/glow.tsx")).toContain("prefers-reduced-motion");
    const silent = scripted
      .filter((path) => !SCROLL_ONLY.includes(path) && !TOLD.includes(path))
      .filter((path) => !read(path).includes("prefers-reduced-motion"));
    expect(silent).toEqual([]);
    for (const path of [...SCROLL_ONLY, ...TOLD]) expect(scripted).toContain(path);
  });
});
