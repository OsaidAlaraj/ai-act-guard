import { defineConfig } from "vitest/config";

// One test run for the whole workspace. Part of the `pnpm verify` gate (adr-002).
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: [
      "packages/*/src/**/*.test.ts",
      "apps/web/src/**/*.test.{ts,tsx}",
      "scripts/*.test.ts",
    ],
    environment: "node",
    // Component tests render to a string; the app itself is compiled by Next.
    // (tsconfig says `preserve`, which Vitest cannot run.)
    testTimeout: 60_000,
    // Each file boots its own in-process PostgreSQL; unbounded workers starve one another and
    // the timing test (report-pdf) then fails on load, not on a defect.
    maxWorkers: 4,
  },
});
