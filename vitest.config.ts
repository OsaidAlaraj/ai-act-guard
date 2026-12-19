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
    testTimeout: 20_000,
  },
});
